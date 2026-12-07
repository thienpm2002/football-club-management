package com.thienpm.footballclub.user.repository;

import com.thienpm.footballclub.user.dto.AdminDashboardSummaryResponse;
import com.thienpm.footballclub.user.entity.User;
import com.thienpm.footballclub.user.enums.AccountStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.Optional;

public interface UserRepository extends
        JpaRepository<User, Long>,
        JpaSpecificationExecutor<User>
{

    boolean existsByEmail(String email);

    Optional<User> findByEmail(String email);

    boolean existsByRole_Name(String roleName);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
    SELECT u FROM User u
    WHERE u.id = :userId
    """)
    Optional<User> findByIdForUpdate(@Param("userId") Long userId);

    @Query("""
    SELECT new com.thienpm.footballclub.user.dto.AdminDashboardSummaryResponse(
        COUNT(u),
        COALESCE(SUM(
            CASE WHEN u.accountStatus = :activeStatus THEN 1L ELSE 0L END
        ), 0L),
        COALESCE(SUM(
            CASE WHEN u.accountStatus IN :restrictedStatuses THEN 1L ELSE 0L END
        ), 0L)
    )
    FROM User u
    """)
    AdminDashboardSummaryResponse getDashboardSummary(
            @Param("activeStatus") AccountStatus activeStatus,
            @Param("restrictedStatuses") Collection<AccountStatus> restrictedStatuses
    );

}
