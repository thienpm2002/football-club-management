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

public interface AuditRecordRepository
        extends JpaRepository<AuditRecord, Long> {

    @EntityGraph(attributePaths = "actor")
    @Query(
            value = """
            SELECT a
            FROM AuditRecord a
            LEFT JOIN a.actor actor
            LEFT JOIN User target
                ON target.id = a.targetId
                AND a.targetType = :targetType
            WHERE
                (
                    :keyword IS NULL
                    OR LOWER(actor.displayName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR LOWER(actor.email) LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR LOWER(target.displayName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR LOWER(target.email) LIKE LOWER(CONCAT('%', :keyword, '%'))
                )
                AND (:action IS NULL OR a.action = :action)
                AND (:targetId IS NULL OR (
                    a.targetType = :targetType
                    AND a.targetId = :targetId
                ))
                AND (:fromDate IS NULL OR a.occurredAt >= :fromDate)
                AND (:toDateExclusive IS NULL OR a.occurredAt < :toDateExclusive)
            """,
            countQuery = """
            SELECT COUNT(a)
            FROM AuditRecord a
            LEFT JOIN a.actor actor
            LEFT JOIN User target
                ON target.id = a.targetId
                AND a.targetType = :targetType
            WHERE
                (
                    :keyword IS NULL
                    OR LOWER(actor.displayName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR LOWER(actor.email) LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR LOWER(target.displayName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR LOWER(target.email) LIKE LOWER(CONCAT('%', :keyword, '%'))
                )
                AND (:action IS NULL OR a.action = :action)
                AND (:targetId IS NULL OR (
                    a.targetType = :targetType
                    AND a.targetId = :targetId
                ))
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
