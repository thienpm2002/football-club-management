
package com.thienpm.footballclub.config.properties;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;

@ConfigurationProperties(prefix = "app.security.rate-limit")
public record RateLimitProperties(
        Login login,
        Register register,
        ForgotPassword forgotPassword,
        ResendVerification resendVerification,
        VerifyEmail verifyEmail,
        ResetPassword resetPassword
) {
    public record Login(
            int ipCapacity,
            int ipRefillTokens,
            Duration ipRefillDuration,
            int emailCapacity,
            int emailRefillTokens,
            Duration emailRefillDuration
    ) {}

    public record Register(
            int ipCapacity,
            int ipRefillTokens,
            Duration ipRefillDuration
    ) {}

    public record ForgotPassword(
            int ipCapacity,
            int ipRefillTokens,
            Duration ipRefillDuration,
            int emailCapacity,
            int emailRefillTokens,
            Duration emailRefillDuration
    ) {}

    public record ResendVerification(
            int ipCapacity,
            int ipRefillTokens,
            Duration ipRefillDuration,
            int emailCapacity,
            int emailRefillTokens,
            Duration emailRefillDuration
    ) {}

    public record VerifyEmail(
            int ipCapacity,
            int ipRefillTokens,
            Duration ipRefillDuration
    ) {}

    public record ResetPassword(
            int ipCapacity,
            int ipRefillTokens,
            Duration ipRefillDuration
    ) {}
}

