package com.thienpm.footballclub.audit.repository;

import com.thienpm.footballclub.audit.entity.AuditRecord;
import com.thienpm.footballclub.audit.enums.AuditAction;
import com.thienpm.footballclub.audit.enums.AuditTargetType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Optional;

public interface AuditRecordRepository
        extends JpaRepository<AuditRecord, Long> {

    @EntityGraph(attributePaths = "actor")
    Optional<AuditRecord> findWithActorById(Long id);

    @EntityGraph(attributePaths = "actor")
    @Query(
            value = """
            SELECT a
            FROM AuditRecord a
            LEFT JOIN a.actor actor

            LEFT JOIN User userTarget
                ON userTarget.id = a.targetId
                AND a.targetType = :userTargetType

            LEFT JOIN Membership membershipTarget
                ON membershipTarget.id = a.targetId
                AND a.targetType = :membershipTargetType

            LEFT JOIN membershipTarget.user membershipUser

            LEFT JOIN MembershipRequest requestTarget
                ON requestTarget.id = a.targetId
                AND a.targetType = :membershipRequestTargetType

            LEFT JOIN requestTarget.user applicant

            WHERE
                (
                    :keyword IS NULL
                    OR LOWER(actor.displayName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR LOWER(actor.email) LIKE LOWER(CONCAT('%', :keyword, '%'))

                    OR LOWER(userTarget.displayName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR LOWER(userTarget.email) LIKE LOWER(CONCAT('%', :keyword, '%'))

                    OR LOWER(membershipUser.displayName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR LOWER(membershipUser.email) LIKE LOWER(CONCAT('%', :keyword, '%'))

                    OR LOWER(applicant.displayName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR LOWER(applicant.email) LIKE LOWER(CONCAT('%', :keyword, '%'))
                )
                AND (:action IS NULL OR a.action = :action)
                AND (:targetType IS NULL OR a.targetType = :targetType)
                AND (:targetId IS NULL OR a.targetId = :targetId)
                AND (:fromDate IS NULL OR a.occurredAt >= :fromDate)
                AND (:toDateExclusive IS NULL OR a.occurredAt < :toDateExclusive)
            """,
            countQuery = """
            SELECT COUNT(a)
            FROM AuditRecord a
            LEFT JOIN a.actor actor

            LEFT JOIN User userTarget
                ON userTarget.id = a.targetId
                AND a.targetType = :userTargetType

            LEFT JOIN Membership membershipTarget
                ON membershipTarget.id = a.targetId
                AND a.targetType = :membershipTargetType

            LEFT JOIN membershipTarget.user membershipUser

            LEFT JOIN MembershipRequest requestTarget
                ON requestTarget.id = a.targetId
                AND a.targetType = :membershipRequestTargetType

            LEFT JOIN requestTarget.user applicant

            WHERE
                (
                    :keyword IS NULL
                    OR LOWER(actor.displayName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR LOWER(actor.email) LIKE LOWER(CONCAT('%', :keyword, '%'))

                    OR LOWER(userTarget.displayName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR LOWER(userTarget.email) LIKE LOWER(CONCAT('%', :keyword, '%'))

                    OR LOWER(membershipUser.displayName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR LOWER(membershipUser.email) LIKE LOWER(CONCAT('%', :keyword, '%'))

                    OR LOWER(applicant.displayName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR LOWER(applicant.email) LIKE LOWER(CONCAT('%', :keyword, '%'))
                )
                AND (:action IS NULL OR a.action = :action)
                AND (:targetType IS NULL OR a.targetType = :targetType)
                AND (:targetId IS NULL OR a.targetId = :targetId)
                AND (:fromDate IS NULL OR a.occurredAt >= :fromDate)
                AND (:toDateExclusive IS NULL OR a.occurredAt < :toDateExclusive)
            """
    )
    Page<AuditRecord> findAllWithFilters(
            @Param("keyword") String keyword,
            @Param("action") AuditAction action,
            @Param("targetType") AuditTargetType targetType,
            @Param("targetId") Long targetId,
            @Param("userTargetType") AuditTargetType userTargetType,
            @Param("membershipTargetType") AuditTargetType membershipTargetType,
            @Param("membershipRequestTargetType") AuditTargetType membershipRequestTargetType,
            @Param("fromDate") LocalDateTime fromDate,
            @Param("toDateExclusive") LocalDateTime toDateExclusive,
            Pageable pageable
    );
}
