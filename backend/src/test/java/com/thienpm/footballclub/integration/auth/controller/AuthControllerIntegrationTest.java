
package com.thienpm.footballclub.integration.auth.controller;

import com.thienpm.footballclub.auth.enums.SessionRevokeReason;
import com.thienpm.footballclub.auth.service.RefreshTokenService;
import com.thienpm.footballclub.auth.service.UserSessionService;
import com.thienpm.footballclub.user.entity.Role;
import com.thienpm.footballclub.user.entity.User;
import com.thienpm.footballclub.user.enums.AccountStatus;
import com.thienpm.footballclub.user.repository.RoleRepository;
import com.thienpm.footballclub.user.repository.UserRepository;
import com.thienpm.footballclub.auth.repository.UserSessionRepository;
import jakarta.persistence.EntityManager;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class AuthControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private UserSessionRepository userSessionRepository;

    @Autowired
    private UserSessionService userSessionService;

    @Autowired
    private RefreshTokenService refreshTokenService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private EntityManager entityManager;

    private static final String AUTH_URL = "/api/v1/auth";

    private static final String TEST_PASSWORD = "Password123!";

    @Test
    void shouldReturnCsrfTokenSuccessfully() throws Exception {
        mockMvc.perform(get(AUTH_URL + "/csrf"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty());
    }

    @Test
    void shouldReturnBadRequestWhenRegisterRequestIsInvalid() throws Exception {
        mockMvc.perform(post(AUTH_URL + "/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.errorCode").value("VALIDATION_ERROR"));
    }

    @Test
    void shouldReturnBadRequestWhenLoginRequestIsInvalid() throws Exception {
        mockMvc.perform(post(AUTH_URL + "/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.errorCode").value("VALIDATION_ERROR"));
    }

    @Test
    void shouldLoginSuccessfullyAndSetRefreshCookie() throws Exception {
        createActiveVerifiedUser();

        MvcResult result = mockMvc.perform(post(AUTH_URL + "/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "%s",
                                  "password": "%s"
                                }
                                """.formatted(TEST_EMAIL, TEST_PASSWORD)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("Đăng nhập thành công."))
                .andReturn();

        String setCookie = result.getResponse()
                .getHeader("Set-Cookie");

        assertNotNull(setCookie);
        assertTrue(setCookie.contains("refresh_token="));
        assertTrue(setCookie.contains("HttpOnly"));
        assertTrue(setCookie.contains("Path=/api/v1/auth"));
        assertTrue(setCookie.contains("SameSite=Lax"));
    }

    @Test
    void shouldRefreshTokenSuccessfullyAndSetNewCookie() throws Exception {
        User user = createActiveVerifiedUser();

        var session = userSessionService.createSession(
                user,
                "Chrome",
                "Chrome/158.0",
                "127.0.0.1"
        );

        String rawRefreshToken =
                refreshTokenService.createRefreshToken(session);

        mockMvc.perform(post(AUTH_URL + "/refresh")
                        .with(csrf())
                        .cookie(new Cookie(
                                "refresh_token",
                                rawRefreshToken
                        )))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message")
                        .value("Phiên đăng nhập đã được làm mới."))
                .andExpect(header().exists("Set-Cookie"))
                .andExpect(header().string(
                        "Set-Cookie",
                        org.hamcrest.Matchers.containsString("refresh_token=")
                ))
                .andExpect(header().string(
                        "Set-Cookie",
                        org.hamcrest.Matchers.containsString("HttpOnly")
                ));
    }

    @Test
    void shouldLogoutSuccessfullyAndClearRefreshCookie() throws Exception {
        User user = createActiveVerifiedUser();

        var session = userSessionService.createSession(
                user,
                "Chrome",
                "Chrome/158.0",
                "127.0.0.1"
        );

        String rawRefreshToken =
                refreshTokenService.createRefreshToken(session);

        mockMvc.perform(post(AUTH_URL + "/logout")
                        .with(csrf())
                        .cookie(new Cookie(
                                "refresh_token",
                                rawRefreshToken
                        )))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message")
                        .value("Đăng xuất thành công."))
                .andExpect(header().string(
                        "Set-Cookie",
                        org.hamcrest.Matchers.containsString("Max-Age=0")
                ));

        entityManager.flush();
        entityManager.clear();

        var revokedSession = userSessionRepository
                .findById(session.getId())
                .orElseThrow();

        assertNotNull(revokedSession.getRevokedAt());
        assertEquals(
                SessionRevokeReason.LOGOUT,
                revokedSession.getRevokeReason()
        );
    }

    @Test
    void shouldRejectLogoutAllWhenUserIsNotAuthenticated() throws Exception {
        mockMvc.perform(post(AUTH_URL + "/logout-all")
                        .with(csrf()))
                .andExpect(status().isUnauthorized());
    }

    private static String TEST_EMAIL;

    private User createActiveVerifiedUser() {
        TEST_EMAIL = "controller-test-" + UUID.randomUUID()
                + "@example.com";

        Role userRole = roleRepository
                .findByName("USER")
                .orElseThrow();

        User user = new User();
        user.setEmail(TEST_EMAIL);
        user.setDisplayName("Controller Test User");
        user.setPasswordHash(
                passwordEncoder.encode(TEST_PASSWORD)
        );
        user.setRole(userRole);
        user.setEmailVerified(true);
        user.setAccountStatus(AccountStatus.ACTIVE);

        return userRepository.saveAndFlush(user);
    }
}
