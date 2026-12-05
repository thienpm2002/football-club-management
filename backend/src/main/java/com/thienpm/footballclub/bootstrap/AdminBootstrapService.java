package com.thienpm.footballclub.bootstrap;

import com.thienpm.footballclub.user.entity.Role;
import com.thienpm.footballclub.user.entity.User;
import com.thienpm.footballclub.user.enums.AccountStatus;
import com.thienpm.footballclub.user.repository.RoleRepository;
import com.thienpm.footballclub.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Service
@RequiredArgsConstructor
public class AdminBootstrapService {

    private static final String ADMIN_ROLE = "ADMIN";

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public void initializeAdmin(
            String email,
            String password,
            String displayName
    ) {
        // Không tạo thêm ADMIN nếu đã tồn tại
        if (userRepository.existsByRole_Name(ADMIN_ROLE)) {
            return;
        }

        String normalizedEmail = email.trim().toLowerCase(Locale.ROOT);

        // Kiểm tra email đã được sử dụng chưa
        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new IllegalStateException(
                    "Bootstrap ADMIN email is already used by another account."
            );
        }

        // Lấy Role ADMIN đã được seed bằng Flyway
        Role adminRole = roleRepository.findByName(ADMIN_ROLE)
                .orElseThrow(() -> new IllegalStateException(
                        "ADMIN role has not been initialized."
                ));

        User admin = new User();
        admin.setRole(adminRole);
        admin.setEmail(normalizedEmail);
        admin.setPasswordHash(passwordEncoder.encode(password));
        admin.setDisplayName(displayName.trim());
        admin.setEmailVerified(true);
        admin.setAccountStatus(AccountStatus.ACTIVE);

        userRepository.save(admin);
    }
}

