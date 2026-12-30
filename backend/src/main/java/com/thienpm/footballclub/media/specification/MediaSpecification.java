package com.thienpm.footballclub.media.specification;

import com.thienpm.footballclub.media.dto.ManagerMediaFilterRequest;
import com.thienpm.footballclub.media.dto.MediaFilterRequest;
import com.thienpm.footballclub.media.entity.Media;
import com.thienpm.footballclub.media.enums.ModerationStatus;
import com.thienpm.footballclub.media.enums.UploadStatus;
import com.thienpm.footballclub.storage.StorageVisibility;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;

public final class MediaSpecification {

    private MediaSpecification() {
    }

    /**
     * Danh sách cho người xem thường: chỉ media đã upload xong và đang hiển thị.
     * includePrivate = true với thành viên ACTIVE và manager.
     */
    public static Specification<Media> forViewerList(
            MediaFilterRequest request,
            boolean includePrivate
    ) {
        return (root, query, cb) -> {
            List<Predicate> predicates = commonPredicates(root, cb, request);

            predicates.add(cb.equal(root.get("uploadStatus"), UploadStatus.READY));
            predicates.add(cb.equal(root.get("moderationStatus"), ModerationStatus.VISIBLE));

            if (!includePrivate) {
                predicates.add(cb.equal(root.get("visibility"), StorageVisibility.PUBLIC));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    /** Danh sách cho manager: thấy mọi trạng thái, DELETED chỉ hiện khi lọc đúng trạng thái đó. */
    public static Specification<Media> forManagerList(ManagerMediaFilterRequest request) {
        return (root, query, cb) -> {
            List<Predicate> predicates = commonPredicates(root, cb, request);

            if (request.getVisibility() != null) {
                predicates.add(cb.equal(root.get("visibility"), request.getVisibility()));
            }

            if (request.getUploadStatus() != null) {
                predicates.add(cb.equal(root.get("uploadStatus"), request.getUploadStatus()));
            }

            if (request.getModerationStatus() != null) {
                predicates.add(cb.equal(root.get("moderationStatus"), request.getModerationStatus()));
            } else {
                predicates.add(cb.notEqual(root.get("moderationStatus"), ModerationStatus.DELETED));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    private static List<Predicate> commonPredicates(
            Root<Media> root,
            CriteriaBuilder cb,
            MediaFilterRequest request
    ) {
        List<Predicate> predicates = new ArrayList<>();

        if (request.getKeyword() != null && !request.getKeyword().isBlank()) {
            String keyword = "%" + request.getKeyword().trim().toLowerCase() + "%";
            predicates.add(cb.like(
                    cb.lower(cb.coalesce(root.<String>get("title"), "")),
                    keyword
            ));
        }

        if (request.getMediaType() != null) {
            predicates.add(cb.equal(root.get("mediaType"), request.getMediaType()));
        }

        if (request.getEventId() != null) {
            predicates.add(cb.equal(root.get("event").get("id"), request.getEventId()));
        }

        if (request.getMatchId() != null) {
            predicates.add(cb.equal(root.get("match").get("id"), request.getMatchId()));
        }

        if (Boolean.TRUE.equals(request.getHasMatch())) {
            predicates.add(cb.isNotNull(root.get("match")));
        }

        return predicates;
    }
}
