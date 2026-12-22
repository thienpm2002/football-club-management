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
            WHERE
                (
                    :keyword IS NULL
                    OR LOWER(COALESCE(actor.displayName, ''))
                        LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR LOWER(COALESCE(actor.email, ''))
                        LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR LOWER(COALESCE(a.targetDisplayName, ''))
                        LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR LOWER(COALESCE(a.targetEmail, ''))
                        LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR LOWER(COALESCE(a.reason, ''))
                        LIKE LOWER(CONCAT('%', :keyword, '%'))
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
            WHERE
                (
                    :keyword IS NULL
                    OR LOWER(COALESCE(actor.displayName, ''))
                        LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR LOWER(COALESCE(actor.email, ''))
                        LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR LOWER(COALESCE(a.targetDisplayName, ''))
                        LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR LOWER(COALESCE(a.targetEmail, ''))
                        LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR LOWER(COALESCE(a.reason, ''))
                        LIKE LOWER(CONCAT('%', :keyword, '%'))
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
            @Param("fromDate") LocalDateTime fromDate,
            @Param("toDateExclusive") LocalDateTime toDateExclusive,
            Pageable pageable
    );
}