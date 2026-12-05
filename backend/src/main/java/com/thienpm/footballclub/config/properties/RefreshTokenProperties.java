package com.thienpm.footballclub.config.properties;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.security.refresh-token")
public record RefreshTokenProperties(
        boolean cookieSecure,
        String cookieSameSite,
        String cookiePath,
        long expirationDays
) {}
