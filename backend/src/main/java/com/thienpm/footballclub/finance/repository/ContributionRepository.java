package com.thienpm.footballclub.finance.repository;

import com.thienpm.footballclub.finance.entity.Contribution;
import com.thienpm.footballclub.finance.enums.contribution.ContributionStatus;
import com.thienpm.footballclub.finance.enums.contribution.ContributionType;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ContributionRepository extends
        JpaRepository<Contribution, Long>,
        JpaSpecificationExecutor<Contribution> {

    @EntityGraph(attributePaths = {"contributor", "campaign"})
    Optional<Contribution> findWithDetailsById(Long id);

    @EntityGraph(attributePaths = "contributor")
    List<Contribution> findAllByCampaign_IdAndContributor_IdIn(
            Long campaignId,
            Collection<Long> contributorIds
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @EntityGraph(attributePaths = {
            "contributor",
            "campaign"
    })
    @Query("""
    SELECT c
    FROM Contribution c
    WHERE c.id = :id
    """)
    Optional<Contribution> findWithDetailsByIdForUpdate(@Param("id") Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT c
        FROM Contribution c
        WHERE c.id = :id
        """)
    Optional<Contribution> findByIdForUpdate(
            @Param("id") Long id
    );

    @Query("""
            SELECT c.contributionType AS contributionType,
                   COALESCE(SUM(c.amount), 0L) AS totalAmount,
                   COUNT(c) AS totalCount
            FROM Contribution c
            WHERE c.status = :status
            GROUP BY c.contributionType
            """)
    List<ConfirmedContributionTotal> summarizeByStatus(
            @Param("status") ContributionStatus status
    );

    boolean existsByContributionTypeAndStatus(
            ContributionType contributionType,
            ContributionStatus status
    );

    @EntityGraph(attributePaths = {"createdBy"})
    Optional<Contribution> findFirstByContributionTypeAndStatus(
            ContributionType contributionType,
            ContributionStatus status
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @EntityGraph(attributePaths = {"createdBy"})
    @Query("""
            SELECT c
            FROM Contribution c
            WHERE c.id = :id
              AND c.contributionType = :contributionType
            """)
    Optional<Contribution> findByIdAndTypeForUpdate(
            @Param("id") Long id,
            @Param("contributionType") ContributionType contributionType
    );

}

