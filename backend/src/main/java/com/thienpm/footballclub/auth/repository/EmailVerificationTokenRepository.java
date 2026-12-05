package com.thienpm.footballclub.auth.repository;

import com.thienpm.footballclub.auth.entity.EmailVerificationToken;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Optional;

public interface EmailVerificationTokenRepository
        extends JpaRepository<EmailVerificationToken, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT evt
        FROM EmailVerificationToken evt
        WHERE evt.tokenHash = :tokenHash
        """)
    Optional<EmailVerificationToken> findByTokenHashForUpdate(
            @Param("tokenHash") String tokenHash
    );

    Optional<EmailVerificationToken> findFirstByUser_IdOrderByCreatedAtDesc(
            Long userId
    );

    Optional<EmailVerificationToken> findByTokenHash(String tokenHash);

    @Modifying
    @Query("""
        UPDATE EmailVerificationToken evt
        SET evt.revokedAt = :now
        WHERE evt.user.id = :userId
          AND evt.usedAt IS NULL
          AND evt.revokedAt IS NULL
        """)
    int revokeAllUnusedTokensByUserId(
            @Param("userId") Long userId,
            @Param("now") LocalDateTime now
    );
}
