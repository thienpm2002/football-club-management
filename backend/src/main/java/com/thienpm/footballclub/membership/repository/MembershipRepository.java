package com.thienpm.footballclub.membership.repository;

import com.thienpm.footballclub.membership.dto.member.*;
import com.thienpm.footballclub.membership.entity.Membership;
import com.thienpm.footballclub.membership.enums.MembershipStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface MembershipRepository extends JpaRepository<Membership, Long> {

    Optional<Membership> findFirstByUser_IdOrderByJoinedAtDescIdDesc(
            Long userId
    );

    boolean existsByUser_IdAndStatus(
            Long userId,
            MembershipStatus status
    );


    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @EntityGraph(attributePaths = "user")
    @Query("""
            SELECT m
            FROM Membership m
            WHERE m.user.id = :userId
              AND m.status = :status
            """)
    Optional<Membership> findByUser_IdAndStatusForUpdate(
            @Param("userId") Long userId,
            @Param("status") MembershipStatus status
    );

    Optional<Membership> findByUser_IdAndStatus(
            Long userId,
            MembershipStatus status
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @EntityGraph(attributePaths = "user")
    @Query("""
            SELECT m
            FROM Membership m
            WHERE m.id = :membershipId
              AND m.status = :status
            """)
    Optional<Membership> findByIdAndStatusForUpdate(
            @Param("membershipId") Long membershipId,
            @Param("status") MembershipStatus status
    );


    @EntityGraph(attributePaths = "user")
    @Query("""
            SELECT m
            FROM Membership m
            WHERE m.status = :status
            """)
    List<Membership> findAllWithUserByStatus(
      MembershipStatus status
    );

    @EntityGraph(attributePaths = {"user", "approvedBy"})
    Optional<Membership> findWithDetailsById(Long membershipId);

    @Query("""
            SELECT new com.thienpm.footballclub.membership.dto.member.MemberResponse(
                u.id,
                u.displayName,
                u.avatarUrl,
                m.joinedAt
            )
            FROM Membership m
            JOIN m.user u
            WHERE m.status = :status
              AND (
                    :keyword IS NULL
                    OR LOWER(u.displayName) LIKE LOWER(CONCAT('%', :keyword, '%'))
              )
            """)
    Page<MemberResponse> findMembers(
            @Param("status") MembershipStatus status,
            @Param("keyword") String keyword,
            Pageable pageable
    );

    @Query("""
            SELECT new com.thienpm.footballclub.membership.dto.member.ManagerMemberResponse(
                m.id,
                u.id,
                u.displayName,
                u.avatarUrl,
                u.email,
                u.phone,
                m.joinedAt
            )
            FROM Membership m
            JOIN m.user u
            WHERE m.status = :status
              AND (
                    :keyword IS NULL
                    OR LOWER(u.displayName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR LOWER(u.email) LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR LOWER(u.phone) LIKE LOWER(CONCAT('%', :keyword, '%'))
              )
            """)
    Page<ManagerMemberResponse> findManagerMembers(
            @Param("status") MembershipStatus status,
            @Param("keyword") String keyword,
            Pageable pageable
    );

    @Query("""
            SELECT new com.thienpm.footballclub.membership.dto.member.ManagerMemberHistoryResponse(
                m.id,
                u.id,
                u.displayName,
                u.avatarUrl,
                u.email,
                u.phone,
                m.joinedAt,
                m.leftAt
            )
            FROM Membership m
            JOIN m.user u
            WHERE m.status = :status
              AND (
                    :keyword IS NULL
                    OR LOWER(u.displayName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR LOWER(u.email) LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR LOWER(u.phone) LIKE LOWER(CONCAT('%', :keyword, '%'))
              )
            """)
    Page<ManagerMemberHistoryResponse> findManagerMemberHistory(
            @Param("status") MembershipStatus status,
            @Param("keyword") String keyword,
            Pageable pageable
    );

    @Query("""
            SELECT new com.thienpm.footballclub.membership.dto.member.ManagerMemberSummaryResponse(
                COUNT(m),
                COALESCE(SUM(
                    CASE WHEN m.joinedAt >= :last30DaysStart
                        AND m.joinedAt <= :now
                        THEN 1L ELSE 0L END
                ), 0L),
                COALESCE(SUM(
                    CASE WHEN m.joinedAt >= :last7DaysStart
                        AND m.joinedAt <= :now
                        THEN 1L ELSE 0L END
                ), 0L)
            )
            FROM Membership m
            WHERE m.status = :activeStatus
            """)
    ManagerMemberSummaryResponse getManagerMemberSummary(
            @Param("activeStatus") MembershipStatus activeStatus,
            @Param("last30DaysStart") LocalDateTime last30DaysStart,
            @Param("last7DaysStart") LocalDateTime last7DaysStart,
            @Param("now") LocalDateTime now
    );

    @Query("""
            SELECT new com.thienpm.footballclub.membership.dto.member.ManagerMemberHistorySummaryResponse(
                COUNT(m),
                COALESCE(SUM(
                    CASE WHEN m.leftAt >= :last30DaysStart
                        AND m.leftAt <= :now
                        THEN 1L ELSE 0L END
                ), 0L),
                COALESCE(SUM(
                    CASE WHEN m.leftAt >= :last7DaysStart
                        AND m.leftAt <= :now
                        THEN 1L ELSE 0L END
                ), 0L)
            )
            FROM Membership m
            WHERE m.status = :leftStatus
            """)
    ManagerMemberHistorySummaryResponse getManagerMemberHistorySummary(
            @Param("leftStatus") MembershipStatus leftStatus,
            @Param("last30DaysStart") LocalDateTime last30DaysStart,
            @Param("last7DaysStart") LocalDateTime last7DaysStart,
            @Param("now") LocalDateTime now
    );
}
