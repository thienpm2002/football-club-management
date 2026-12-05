package com.thienpm.footballclub.config.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;

import java.util.ArrayList;

@Configuration
public class JwtAuthenticationConverterConfig {

    @Bean
    public Converter<Jwt, AbstractAuthenticationToken>
    jwtAuthenticationConverter() {

        JwtGrantedAuthoritiesConverter defaultAuthoritiesConverter =
                new JwtGrantedAuthoritiesConverter();

        return jwt -> {
            var authorities = new ArrayList<>(
                    defaultAuthoritiesConverter.convert(jwt)
            );

            String role = jwt.getClaimAsString("role");

            if (role != null && !role.isBlank()) {
                authorities.add(
                        new SimpleGrantedAuthority("ROLE_" + role)
                );
            }

            return new JwtAuthenticationToken(jwt, authorities);
        };
    }
}


