package com.thienpm.footballclub.common.ratelimit;

import com.thienpm.footballclub.common.response.ApiErrorResponse;
import com.thienpm.footballclub.config.properties.RateLimitProperties;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.time.Instant;
import java.util.List;
import java.util.Map;

@Slf4j
@Component
public class RateLimitFilter extends OncePerRequestFilter {

    private final RateLimitingService rateLimitingService;
    private final RateLimitKeyGenerator keyGenerator;
    private final RateLimitProperties properties;
    private final ObjectMapper objectMapper;

    public RateLimitFilter(
            RateLimitingService rateLimitingService,
            RateLimitKeyGenerator keyGenerator,
            RateLimitProperties properties,
            ObjectMapper objectMapper
    ) {
        this.rateLimitingService = rateLimitingService;
        this.keyGenerator = keyGenerator;
        this.properties = properties;
        this.objectMapper = objectMapper;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {

        String endpoint = resolveEndpoint(request);

        if (endpoint == null) {
            filterChain.doFilter(request, response);
            return;
        }

        String clientIp = request.getRemoteAddr();
        String key = keyGenerator.ipKey(endpoint, clientIp);

        boolean allowed = rateLimitingService.allowRequest(
                key,
                getIpPolicy(endpoint)
        );

        if (!allowed) {
            writeRateLimitResponse(request, response);

            log.warn(
                    "Rate limit exceeded. method={}, endpoint={}, clientIp={}",
                    request.getMethod(),
                    endpoint,
                    clientIp
            );

            return;
        }

        filterChain.doFilter(request, response);
    }

    private String resolveEndpoint(HttpServletRequest request) {
        String method = request.getMethod();
        String path = request.getServletPath();

        if (HttpMethod.POST.matches(method)) {
            return switch (path) {
                case "/api/v1/auth/login" -> "login";
                case "/api/v1/auth/register" -> "register";
                case "/api/v1/auth/forgot-password" -> "forgot-password";
                case "/api/v1/auth/resend-verification" -> "resend-verification";
                case "/api/v1/auth/reset-password" -> "reset-password";
                default -> null;
            };
        }

        if (HttpMethod.GET.matches(method)
                && "/api/v1/auth/verify-email".equals(path)) {
            return "verify-email";
        }

        return null;
    }

    private RateLimitPolicy getIpPolicy(String endpoint) {
        return switch (endpoint) {
            case "login" -> {
                var config = properties.login();
                yield new RateLimitPolicy(
                        config.ipCapacity(),
                        config.ipRefillTokens(),
                        config.ipRefillDuration()
                );
            }
            case "register" -> {
                var config = properties.register();
                yield new RateLimitPolicy(
                        config.ipCapacity(),
                        config.ipRefillTokens(),
                        config.ipRefillDuration()
                );
            }
            case "forgot-password" -> {
                var config = properties.forgotPassword();
                yield new RateLimitPolicy(
                        config.ipCapacity(),
                        config.ipRefillTokens(),
                        config.ipRefillDuration()
                );
            }
            case "resend-verification" -> {
                var config = properties.resendVerification();
                yield new RateLimitPolicy(
                        config.ipCapacity(),
                        config.ipRefillTokens(),
                        config.ipRefillDuration()
                );
            }
            case "verify-email" -> {
                var config = properties.verifyEmail();
                yield new RateLimitPolicy(
                        config.ipCapacity(),
                        config.ipRefillTokens(),
                        config.ipRefillDuration()
                );
            }
            case "reset-password" -> {
                var config = properties.resetPassword();
                yield new RateLimitPolicy(
                        config.ipCapacity(),
                        config.ipRefillTokens(),
                        config.ipRefillDuration()
                );
            }
            default -> throw new IllegalArgumentException(
                    "Unsupported rate limit endpoint: " + endpoint
            );
        };
    }

    private void writeRateLimitResponse(
            HttpServletRequest request,
            HttpServletResponse response
    ) throws IOException {

        response.setStatus(429);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");

        ApiErrorResponse errorResponse = new ApiErrorResponse(
                false,
                "Too many requests. Please try again later.",
                "TOO_MANY_REQUESTS",
                List.of(),
                Instant.now(),
                request.getRequestURI()
        );

        objectMapper.writeValue(response.getWriter(), errorResponse);
    }
}
