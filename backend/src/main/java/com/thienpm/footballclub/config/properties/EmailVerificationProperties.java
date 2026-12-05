package com.thienpm.footballclub.config.properties;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.security.email-verification")
public record EmailVerificationProperties(
        long expirationMinutes,
        long resendCooldownSeconds,
        String verificationUrl
) {
}
