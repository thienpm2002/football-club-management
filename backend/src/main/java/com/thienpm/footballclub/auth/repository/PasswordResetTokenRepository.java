
package com.thienpm.footballclub.auth.repository;

import com.thienpm.footballclub.auth.entity.PasswordResetToken;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface PasswordResetTokenRepository
        extends JpaRepository<PasswordResetToken, Long> {

    Optional<PasswordResetToken> findByTokenHash(String tokenHash);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT t
            FROM PasswordResetToken t
            WHERE t.tokenHash = :tokenHash
            """)
    Optional<PasswordResetToken> findByTokenHashForUpdate(
            @Param("tokenHash") String tokenHash
    );

    Optional<PasswordResetToken> findTopByUser_IdOrderByCreatedAtDesc(Long userId);

    @Modifying
    @Query("""
        UPDATE PasswordResetToken prt
        SET prt.revokedAt = :now
        WHERE prt.user.id = :userId
          AND prt.usedAt IS NULL
          AND prt.revokedAt IS NULL
        """)
    int revokeAllUnusedTokensByUserId(
            @Param("userId") Long userId,
            @Param("now") LocalDateTime now
    );
}

