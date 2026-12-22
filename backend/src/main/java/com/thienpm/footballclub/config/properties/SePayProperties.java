package com.thienpm.footballclub.config.properties;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "sepay")
public record SePayProperties(
        String merchantId,
        String secretKey,
        String checkoutUrl,
        String ipnSecretKey,
        String apiBaseUrl,
        long paymentExpirationMinutes,
        String successUrl,
        String errorUrl,
        String cancelUrl
) {
}
