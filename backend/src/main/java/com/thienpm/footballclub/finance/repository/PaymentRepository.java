package com.thienpm.footballclub.finance.repository;

import com.thienpm.footballclub.finance.entity.Payment;
import com.thienpm.footballclub.finance.enums.payment.PaymentStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    boolean existsByContribution_IdAndStatus(
            Long contributionId,
            PaymentStatus status
    );

    Page<Payment> findAllByContribution_Id(
            Long contributionId,
            Pageable pageable
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @EntityGraph(attributePaths = {
            "contribution",
            "contribution.contributor",
            "contribution.campaign",
            "confirmedBy"
    })
    @Query("SELECT p FROM Payment p WHERE p.id = :id")
    Optional<Payment> findWithDetailsByIdForUpdate(
            @Param("id") Long id
    );

    @EntityGraph(attributePaths = {
            "contribution",
            "contribution.contributor",
            "contribution.campaign",
            "confirmedBy"
    })
    Optional<Payment> findWithDetailsById(Long id);

    @Query("""
        SELECT p
        FROM Payment p
        WHERE p.contribution.id IN :contributionIds
          AND (
                p.status = com.thienpm.footballclub.finance.enums.payment.PaymentStatus.SUCCEEDED
                OR (
                    p.status = com.thienpm.footballclub.finance.enums.payment.PaymentStatus.PENDING
                    AND p.paymentMethod = com.thienpm.footballclub.finance.enums.payment.PaymentMethod.CASH
                )
          )
        """)
    List<Payment> findCampaignMemberPayments(
            @Param("contributionIds") Collection<Long> contributionIds
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @EntityGraph(attributePaths = {
            "contribution",
            "contribution.contributor",
            "contribution.campaign"
    })
    @Query("""
        SELECT p
        FROM Payment p
        WHERE p.paymentReference = :paymentReference
        """)
    Optional<Payment> findByPaymentReferenceForUpdate(
            @Param("paymentReference") String paymentReference
    );

    boolean existsByProviderTransactionIdAndIdNot(
            String providerTransactionId,
            Long paymentId
    );

    @Query("""
    SELECT
        p.id AS id,
        p.paymentReference AS paymentReference,
        p.amount AS amount
    FROM Payment p
    WHERE p.status = com.thienpm.footballclub.finance.enums.payment.PaymentStatus.PENDING
      AND p.paymentMethod = com.thienpm.footballclub.finance.enums.payment.PaymentMethod.ONLINE_GATEWAY
      AND p.provider = 'SEPAY'
      AND p.expiresAt IS NOT NULL
      AND p.expiresAt <= :now
    ORDER BY p.expiresAt ASC
    """)
    List<ExpiredPaymentCandidate> findExpiredOnlinePayments(
            @Param("now") LocalDateTime now
    );
}

