package com.thienpm.footballclub.common.ratelimit;

import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Locale;

@Component
public class RateLimitKeyGenerator {

    public String ipKey(String endpoint, String ip) {
        return "rate-limit:%s:ip:%s".formatted(endpoint, ip);
    }

    public String emailKey(String endpoint, String email) {
        String normalizedEmail = email.trim().toLowerCase(Locale.ROOT);
        String emailHash = sha256(normalizedEmail);

        return "rate-limit:%s:email:%s".formatted(endpoint, emailHash);
    }

    private String sha256(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(value.getBytes(StandardCharsets.UTF_8));

            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 algorithm is unavailable", exception);
        }
    }
}

