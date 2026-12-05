package com.thienpm.footballclub.config.properties;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.security.password-reset")
public record PasswordResetProperties(
        long expirationMinutes,
        long resendCooldownSeconds,
        String resetUrl
) {
}
