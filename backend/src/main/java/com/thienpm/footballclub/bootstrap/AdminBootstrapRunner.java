package com.thienpm.footballclub.bootstrap;

import com.thienpm.footballclub.config.properties.AdminBootstrapProperties;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(
        prefix = "app.bootstrap-admin",
        name = "enabled",
        havingValue = "true"
)
@RequiredArgsConstructor
public class AdminBootstrapRunner implements ApplicationRunner {

    private final AdminBootstrapService adminBootstrapService;
    private final AdminBootstrapProperties properties;


    @Override
    public void run(ApplicationArguments args) {
        if (properties.email().isBlank() || properties.password().isBlank()) {
            throw new IllegalStateException(
                    "Bootstrap ADMIN is enabled but email or password is missing."
            );
        }

        adminBootstrapService.initializeAdmin(
                properties.email(),
                properties.password(),
                properties.displayName()
        );
    }
}

