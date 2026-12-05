package com.thienpm.footballclub.user.service;

import com.thienpm.footballclub.user.dto.AdminDashboardSummaryResponse;
import com.thienpm.footballclub.user.enums.AccountStatus;
import com.thienpm.footballclub.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class AdminDashboardService {
    private final UserRepository userRepository;


    @Transactional(readOnly = true)
    public AdminDashboardSummaryResponse getSummary() {
        return userRepository.getDashboardSummary(
                AccountStatus.ACTIVE,
                List.of(
                        AccountStatus.LOCKED,
                        AccountStatus.DISABLED,
                        AccountStatus.ANONYMIZED
                )
        );
    }
}
