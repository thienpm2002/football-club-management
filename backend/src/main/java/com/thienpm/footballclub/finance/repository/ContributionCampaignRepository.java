package com.thienpm.footballclub.finance.repository;

import com.thienpm.footballclub.finance.entity.ContributionCampaign;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.Lock;

import java.util.Optional;

public interface ContributionCampaignRepository
        extends JpaRepository<ContributionCampaign, Long>,
        JpaSpecificationExecutor<ContributionCampaign> {

    @EntityGraph(attributePaths = "createdBy")
    Optional<ContributionCampaign> findWithUserById(Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT c FROM ContributionCampaign c WHERE c.id = :id")
    Optional<ContributionCampaign> findByIdForUpdate(@Param("id") Long id);
}
