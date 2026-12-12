package com.thienpm.footballclub.config.security;

import com.thienpm.footballclub.common.response.ApiErrorResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.oauth2.jwt.JwtValidationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.time.Instant;
import java.util.List;

@Component
@RequiredArgsConstructor
public class JwtAuthenticationEntryPoint implements AuthenticationEntryPoint {

    private final ObjectMapper objectMapper;

    @Override
    public void commence(
            HttpServletRequest request,
            HttpServletResponse response,
            AuthenticationException authException
    ) throws IOException {

        String errorCode;
        String message;

        if (isAccessTokenExpired(authException)) {
            errorCode = "ACCESS_TOKEN_EXPIRED";
            message = "Phiên đăng nhập đã hết hạn.";
        } else if (request.getHeader("Authorization") == null) {
            errorCode = "UNAUTHENTICATED";
            message = "Vui lòng đăng nhập để tiếp tục.";
        } else {
            errorCode = "INVALID_ACCESS_TOKEN";
            message = "Token xác thực không hợp lệ.";
        }

        ApiErrorResponse errorResponse = new ApiErrorResponse(
                false,
                message,
                errorCode,
                List.of(),
                Instant.now(),
                request.getRequestURI()
        );

        response.setStatus(HttpStatus.UNAUTHORIZED.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");

        objectMapper.writeValue(response.getOutputStream(), errorResponse);
    }

    private boolean isAccessTokenExpired(AuthenticationException exception) {
        Throwable cause = exception;

        while (cause != null) {
            if (cause instanceof JwtValidationException jwtException) {
                return jwtException.getErrors().stream()
                        .anyMatch(error ->
                                error.getDescription() != null
                                        && error.getDescription()
                                        .startsWith("Jwt expired at")
                        );
            }

            cause = cause.getCause();
        }

        return false;
    }
}

