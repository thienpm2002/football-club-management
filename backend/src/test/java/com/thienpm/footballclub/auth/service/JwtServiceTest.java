package com.thienpm.footballclub.auth.service;

import com.thienpm.footballclub.config.properties.JwtProperties;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;

import java.time.Duration;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class JwtServiceTest {

    @Mock
    JwtEncoder jwtEncoder;

    JwtService jwtService;

    @BeforeEach
    void setUp() {
        JwtProperties jwtProperties = new JwtProperties(
                "dummy-secret",
                15
        );

        jwtService = new JwtService(jwtProperties, jwtEncoder);
    }

    @Test
    void shouldGenerateAccessTokenSuccessfully() {
        // Arrange
        Jwt encodedJwt = Jwt.withTokenValue("mock-access-token")
                .header("alg", "HS256")
                .claim("sub", "1")
                .claim("sid", "1")
                .claim("role", "USER")
                .build();

        when(jwtEncoder.encode(any(JwtEncoderParameters.class)))
                .thenReturn(encodedJwt);

        // Act
        String accessToken = jwtService.generateAccessToken(1L, 1L, "USER");

        // Assert
        assertNotNull(accessToken);
        assertEquals("mock-access-token", accessToken);

        verify(jwtEncoder, times(1))
                .encode(any(JwtEncoderParameters.class));
    }

    @Test
    void shouldGenerateAccessTokenWithExpectedClaims() {
        // Arrange
        Jwt encodedJwt = Jwt.withTokenValue("mock-access-token")
                .header("alg", "HS256")
                .claim("sub", "1")
                .claim("sid", "1")
                .claim("role", "USER")
                .build();

        when(jwtEncoder.encode(any(JwtEncoderParameters.class)))
                .thenReturn(encodedJwt);

        ArgumentCaptor<JwtEncoderParameters> captor =
                ArgumentCaptor.forClass(JwtEncoderParameters.class);

        // Act
        jwtService.generateAccessToken(1L, 2L, "USER");

        // Assert
        verify(jwtEncoder).encode(captor.capture());

        JwtEncoderParameters parameters = captor.getValue();

        var claims = parameters.getClaims();

        assertEquals("1", claims.getSubject());
        assertEquals("2", claims.getClaim("sid"));

        assertNotNull(claims.getIssuedAt());
        assertNotNull(claims.getExpiresAt());
        assertNotNull(claims.getId());

        assertEquals(
                15,
                Duration.between(
                        claims.getIssuedAt(),
                        claims.getExpiresAt()
                ).toMinutes()
        );
    }
}

