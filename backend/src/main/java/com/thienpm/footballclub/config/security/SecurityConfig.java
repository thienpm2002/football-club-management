package com.thienpm.footballclub.config.security;

import com.thienpm.footballclub.common.ratelimit.RateLimitFilter;
import jakarta.servlet.DispatcherType;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import lombok.RequiredArgsConstructor;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.oauth2.jwt.Jwt;

@Configuration
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationEntryPoint authenticationEntryPoint;
    private final RateLimitFilter rateLimitFilter;
    private final Converter<Jwt, AbstractAuthenticationToken>
            jwtAuthenticationConverter;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .cors(Customizer.withDefaults())
                .formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .sessionManagement(session -> session
                        .sessionCreationPolicy(SessionCreationPolicy.STATELESS)
                )
                .csrf(csrf -> csrf
                        .spa()
                        .requireCsrfProtectionMatcher(request -> {
                            String path = request.getServletPath();
                            String method = request.getMethod();

                            boolean isPostRequest = "POST".equals(method);

                            boolean usesRefreshCookie =
                                    path.equals("/api/v1/auth/refresh")
                                            || path.equals("/api/v1/auth/logout");

                            return isPostRequest && usesRefreshCookie;
                        })
                )
                .addFilterBefore(
                        rateLimitFilter,
                        UsernamePasswordAuthenticationFilter.class
                )
                .authorizeHttpRequests(auth -> auth
                        .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()

                        .requestMatchers("/api/v1/auth/logout-all").authenticated()

                        .requestMatchers(HttpMethod.GET, "/api/v1/media/manager").authenticated()

                        .requestMatchers(
                                "/api/v1/auth/csrf",
                                "/api/v1/auth/**")
                        .permitAll()

                        .requestMatchers(
                                "/api/v1/payments/webhooks/sepay"
                        ).permitAll()

                        .requestMatchers(
                                HttpMethod.GET,
                                // Sự kiện, trận đấu
                                "/api/v1/events",
                                "/api/v1/events/*",
                                "/api/v1/events/*/matches",
                                "/api/v1/matches/*",
                                // Media
                                "/api/v1/media",
                                "/api/v1/media/*",
                                "/api/v1/media/*/access-url",
                                // Bình luận
                                "/api/v1/media/*/comments",
                                "/api/v1/comments/*",
                                "/api/v1/comments/*/replies"
                        ).permitAll()

                        .requestMatchers(HttpMethod.GET, "/actuator/health").permitAll()

                        .anyRequest().authenticated()
                )
                .oauth2ResourceServer(oauth2 -> oauth2
                        .authenticationEntryPoint(authenticationEntryPoint)
                        .jwt(jwt ->
                                jwt.jwtAuthenticationConverter(jwtAuthenticationConverter))
                );

        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
