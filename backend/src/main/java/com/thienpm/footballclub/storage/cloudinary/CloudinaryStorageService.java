package com.thienpm.footballclub.storage.cloudinary;

import com.cloudinary.Cloudinary;
import com.cloudinary.Transformation;
import com.cloudinary.Url;
import com.cloudinary.api.ApiResponse;
import com.cloudinary.api.exceptions.NotFound;
import com.cloudinary.utils.ObjectUtils;
import com.thienpm.footballclub.config.properties.CloudinaryProperties;
import com.thienpm.footballclub.storage.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.Collectors;

@Slf4j
@Service
@ConditionalOnProperty(
        name = "storage.provider",
        havingValue = "cloudinary",
        matchIfMissing = true
)
@RequiredArgsConstructor
public class CloudinaryStorageService implements StorageService {

    private static final String TYPE_UPLOAD = "upload";
    private static final String TYPE_AUTHENTICATED = "authenticated";

    private final Cloudinary cloudinary;
    private final CloudinaryProperties cloudinaryProperties;

    // Content-Type của hệ thống -> format Cloudinary
    private static final Map<String, String> TYPE_TO_FORMAT = Map.of(
            "image/jpeg", "jpg",
            "image/png", "png",
            "image/webp", "webp",
            "video/mp4", "mp4",
            "video/quicktime", "mov",
            "video/webm", "webm"
    );

    // Format Cloudinary -> Content-Type của hệ thống
    private static final Map<String, String> FORMAT_TO_TYPE = Map.of(
            "jpg", "image/jpeg",
            "jpeg", "image/jpeg",
            "png", "image/png",
            "webp", "image/webp",
            "mp4", "video/mp4",
            "mov", "video/quicktime",
            "webm", "video/webm"
    );

    @Override
    public UploadTicket createUploadTicket(UploadRequest req) {
        boolean isPrivate = req.visibility() == StorageVisibility.PRIVATE;

        String allowedFormats = req.allowedContentTypes().stream()
                .map(TYPE_TO_FORMAT::get)
                .filter(Objects::nonNull)
                .sorted()
                .collect(Collectors.joining(","));

        long timestamp = Instant.now().getEpochSecond();
        String assetFolder = assetFolderOf(req.key());

        Map<String, Object> toSign = new HashMap<>();
        toSign.put("public_id", req.key());
        toSign.put("timestamp", timestamp);
        toSign.put("asset_folder", assetFolder);
        toSign.put("allowed_formats", allowedFormats);
        toSign.put("overwrite", "false");

        if (isPrivate) {
            // File PRIVATE: không truy cập được nếu không có URL ký sẵn.
            toSign.put("type", TYPE_AUTHENTICATED);
        }

        String signature = cloudinary.apiSignRequest(
                toSign,
                cloudinaryProperties.apiSecret(),
                cloudinary.config.signatureVersion
        );

        Map<String, String> fields = new HashMap<>();
        fields.put("api_key", cloudinaryProperties.apiKey());
        fields.put("timestamp", String.valueOf(timestamp));
        fields.put("signature", signature);
        fields.put("public_id", req.key());
        fields.put("asset_folder", assetFolder);
        fields.put("allowed_formats", allowedFormats);
        fields.put("overwrite", "false");

        if (isPrivate) {
            fields.put("type", TYPE_AUTHENTICATED);
        }

        String url = "https://api.cloudinary.com/v1_1/%s/%s/upload"
                .formatted(
                        cloudinaryProperties.cloudName(),
                        resourceType(req.kind())
                );

        return new UploadTicket(
                req.key(),
                "POST",
                url,
                Map.copyOf(fields),
                Map.of()
        );
    }

    @Override
    public Optional<StoredObject> stat(
            String key,
            MediaKind kind,
            StorageVisibility visibility
    ) {
        try {
            ApiResponse result = cloudinary.api()
                    .resource(
                            key,
                            ObjectUtils.asMap(
                                    "resource_type", resourceType(kind),
                                    "type", deliveryType(visibility)
                            )
                    );

            return Optional.of(new StoredObject(
                    ((Number) result.get("bytes")).longValue(),
                    FORMAT_TO_TYPE.get((String) result.get("format")),
                    intOrNull(result.get("width")),
                    intOrNull(result.get("height")),
                    result.get("duration") instanceof Number number
                            ? (int) Math.round(number.doubleValue())
                            : null
            ));

        } catch (NotFound ex) {
            return Optional.empty();

        } catch (Exception ex) {
            throw new StorageException(
                    "Cloudinary stat failed: " + key,
                    ex
            );
        }
    }

    @Override
    public void delete(
            String key,
            MediaKind kind,
            StorageVisibility visibility
    ) {
        try {
            cloudinary.uploader().destroy(
                    key,
                    ObjectUtils.asMap(
                            "resource_type", resourceType(kind),
                            "type", deliveryType(visibility),
                            "invalidate", true
                    )
            );

        } catch (Exception ex) {
            log.warn(
                    "Không xóa được {} trên Cloudinary",
                    key,
                    ex
            );
        }
    }

    @Override
    public String publicUrl(
            String key,
            MediaKind kind,
            ImageVariant variant
    ) {
        Url url = cloudinary.url()
                .secure(true)
                .resourceType(resourceType(kind));

        if (kind == MediaKind.IMAGE) {
            switch (variant) {
                case AVATAR_SMALL ->
                        url = url.transformation(square(64));

                case AVATAR ->
                        url = url.transformation(square(256));

                case THUMBNAIL ->
                        url = url.transformation(thumbnail());

                case COVER ->
                        url = url.transformation(cover());

                case ORIGINAL -> {
                    // Không áp dụng transformation
                }
            }
        } else if (variant == ImageVariant.THUMBNAIL) {
            // Poster của video: khung hình đầu tiên, xuất ra JPG.
            url = url.transformation(videoPoster()).format("jpg");
        }

        return url.generate(key);
    }

    @Override
    public String signedUrl(
            String key,
            MediaKind kind,
            ImageVariant variant
    ) {
        Url url = cloudinary.url()
                .secure(true)
                .resourceType(resourceType(kind))
                .type(TYPE_AUTHENTICATED)
                .signed(true);

        if (kind == MediaKind.IMAGE) {
            switch (variant) {
                case THUMBNAIL -> url = url.transformation(thumbnail());
                case COVER -> url = url.transformation(cover());
                default -> {
                    // Không áp dụng transformation
                }
            }
        } else if (variant == ImageVariant.THUMBNAIL) {
            url = url.transformation(videoPoster()).format("jpg");
        }

        return url.generate(key);
    }

    private Transformation<?> square(int size) {
        return new Transformation<>()
                .width(size)
                .height(size)
                .crop("fill")
                .gravity("face")
                .fetchFormat("auto")
                .quality("auto");
    }

    private Transformation<?> thumbnail() {
        return new Transformation<>()
                .width(480)
                .crop("limit")
                .fetchFormat("auto")
                .quality("auto");
    }

    // Ảnh bìa sự kiện / ảnh trang chủ / ảnh xem lớn: đủ nét, nhẹ hơn ảnh gốc nhiều.
    private Transformation<?> cover() {
        return new Transformation<>()
                .width(1600)
                .crop("limit")
                .fetchFormat("auto")
                .quality("auto");
    }

    private Transformation<?> videoPoster() {
        return new Transformation<>()
                .startOffset("0")
                .width(960)
                .crop("limit")
                .quality("auto");
    }

    private static String deliveryType(StorageVisibility visibility) {
        return visibility == StorageVisibility.PRIVATE
                ? TYPE_AUTHENTICATED
                : TYPE_UPLOAD;
    }

    private static String resourceType(MediaKind kind) {
        return kind == MediaKind.VIDEO
                ? "video"
                : "image";
    }

    private static Integer intOrNull(Object value) {
        return value instanceof Number number
                ? number.intValue()
                : null;
    }

    // "expense-evidences/12/3f2b8c1e-..." → "expense-evidences". Lấy đoạn đầu của key làm thư mục hiển thị.
    private static String assetFolderOf(String key) {
        int idx = key.indexOf('/');
        return idx > 0 ? key.substring(0, idx) : "";
    }
}