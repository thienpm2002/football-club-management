package com.thienpm.footballclub.finance.repository;

import com.thienpm.footballclub.membership.entity.Membership;
import com.thienpm.footballclub.membership.enums.MembershipStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

public interface CampaignMemberRepository
        extends Repository<Membership, Long> {

    @Query(
            value = """
                    SELECT m
                    FROM Membership m
                    JOIN FETCH m.user u
                    WHERE m.status = :membershipStatus
                      AND (
                            :keyword IS NULL
                            OR LOWER(u.displayName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                      )
                      AND (
                            :filterStatus IS NULL

                            OR (
                                :filterStatus = 'NOT_CREATED'
                                AND NOT EXISTS (
                                    SELECT c.id
                                    FROM Contribution c
                                    WHERE c.campaign.id = :campaignId
                                      AND c.contributor.id = u.id
                                )
                            )

                            OR (
                                :filterStatus = 'AWAITING_CONFIRMATION'
                                AND EXISTS (
                                    SELECT c.id
                                    FROM Contribution c
                                    WHERE c.campaign.id = :campaignId
                                      AND c.contributor.id = u.id
                                      AND c.status = com.thienpm.footballclub.finance.enums.contribution.ContributionStatus.PENDING
                                      AND EXISTS (
                                          SELECT p.id
                                          FROM Payment p
                                          WHERE p.contribution.id = c.id
                                            AND p.status = com.thienpm.footballclub.finance.enums.payment.PaymentStatus.PENDING
                                            AND p.paymentMethod = com.thienpm.footballclub.finance.enums.payment.PaymentMethod.CASH
                                      )
                                )
                            )

                            OR (
                                :filterStatus = 'PAID'
                                AND EXISTS (
                                    SELECT c.id
                                    FROM Contribution c
                                    WHERE c.campaign.id = :campaignId
                                      AND c.contributor.id = u.id
                                      AND c.status = com.thienpm.footballclub.finance.enums.contribution.ContributionStatus.CONFIRMED
                                )
                            )

                            OR (
                                :filterStatus = 'UNPAID'
                                AND EXISTS (
                                    SELECT c.id
                                    FROM Contribution c
                                    WHERE c.campaign.id = :campaignId
                                      AND c.contributor.id = u.id
                                      AND (
                                          c.status = com.thienpm.footballclub.finance.enums.contribution.ContributionStatus.CANCELLED
                                          OR (
                                              c.status = com.thienpm.footballclub.finance.enums.contribution.ContributionStatus.PENDING
                                              AND NOT EXISTS (
                                                  SELECT p.id
                                                  FROM Payment p
                                                  WHERE p.contribution.id = c.id
                                                    AND p.status = com.thienpm.footballclub.finance.enums.payment.PaymentStatus.PENDING
                                                    AND p.paymentMethod = com.thienpm.footballclub.finance.enums.payment.PaymentMethod.CASH
                                              )
                                          )
                                      )
                                )
                            )
                      )
                    """,
            countQuery = """
                    SELECT COUNT(m)
                    FROM Membership m
                    JOIN m.user u
                    WHERE m.status = :membershipStatus
                      AND (
                            :keyword IS NULL
                            OR LOWER(u.displayName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                      )
                      AND (
                            :filterStatus IS NULL

                            OR (
                                :filterStatus = 'NOT_CREATED'
                                AND NOT EXISTS (
                                    SELECT c.id
                                    FROM Contribution c
                                    WHERE c.campaign.id = :campaignId
                                      AND c.contributor.id = u.id
                                )
                            )

                            OR (
                                :filterStatus = 'AWAITING_CONFIRMATION'
                                AND EXISTS (
                                    SELECT c.id
                                    FROM Contribution c
                                    WHERE c.campaign.id = :campaignId
                                      AND c.contributor.id = u.id
                                      AND c.status = com.thienpm.footballclub.finance.enums.contribution.ContributionStatus.PENDING
                                      AND EXISTS (
                                          SELECT p.id
                                          FROM Payment p
                                          WHERE p.contribution.id = c.id
                                            AND p.status = com.thienpm.footballclub.finance.enums.payment.PaymentStatus.PENDING
                                            AND p.paymentMethod = com.thienpm.footballclub.finance.enums.payment.PaymentMethod.CASH
                                      )
                                )
                            )

                            OR (
                                :filterStatus = 'PAID'
                                AND EXISTS (
                                    SELECT c.id
                                    FROM Contribution c
                                    WHERE c.campaign.id = :campaignId
                                      AND c.contributor.id = u.id
                                      AND c.status = com.thienpm.footballclub.finance.enums.contribution.ContributionStatus.CONFIRMED
                                )
                            )

                            OR (
                                :filterStatus = 'UNPAID'
                                AND EXISTS (
                                    SELECT c.id
                                    FROM Contribution c
                                    WHERE c.campaign.id = :campaignId
                                      AND c.contributor.id = u.id
                                      AND (
                                          c.status = com.thienpm.footballclub.finance.enums.contribution.ContributionStatus.CANCELLED
                                          OR (
                                              c.status = com.thienpm.footballclub.finance.enums.contribution.ContributionStatus.PENDING
                                              AND NOT EXISTS (
                                                  SELECT p.id
                                                  FROM Payment p
                                                  WHERE p.contribution.id = c.id
                                                    AND p.status = com.thienpm.footballclub.finance.enums.payment.PaymentStatus.PENDING
                                                    AND p.paymentMethod = com.thienpm.footballclub.finance.enums.payment.PaymentMethod.CASH
                                              )
                                          )
                                      )
                                )
                            )
                      )
                    """
    )
    Page<Membership> findCampaignMembers(
            @Param("campaignId") Long campaignId,
            @Param("membershipStatus") MembershipStatus membershipStatus,
            @Param("keyword") String keyword,
            @Param("filterStatus") String filterStatus,
            Pageable pageable
    );
}
