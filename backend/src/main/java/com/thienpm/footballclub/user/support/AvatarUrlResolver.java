package com.thienpm.footballclub.user.support;

import com.thienpm.footballclub.storage.ImageVariant;
import com.thienpm.footballclub.storage.MediaKind;
import com.thienpm.footballclub.storage.StorageService;
import com.thienpm.footballclub.user.entity.User;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class AvatarUrlResolver {

    private final StorageService storage;

    public String resolve(User user) {
        if (user.getAvatarStorageKey() != null) {
            return storage.publicUrl(user.getAvatarStorageKey(), MediaKind.IMAGE, ImageVariant.AVATAR);
        }
        return user.getAvatarUrl();   // avatar từ Google/Facebook, hoặc null
    }
}
