package com.thienpm.footballclub.storage;

import java.util.UUID;

public final class StorageKeys {

    private static final String UUID_REGEX =
            "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

    private StorageKeys() {}

    /** avatars/{userId}/{uuid}: không có đuôi file. */
    public static String newAvatarKey(long userId) {
        return "avatars/%d/%s".formatted(userId, UUID.randomUUID());
    }

    /** Chỉ chấp nhận đúng dạng key avatar của đúng user này. */
    public static boolean isAvatarKeyOf(long userId, String key) {
        return key != null && key.matches("avatars/" + userId + "/" + UUID_REGEX);
    }
}
