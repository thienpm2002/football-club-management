package com.thienpm.footballclub.membership.repository;

import com.thienpm.footballclub.membership.dto.membershipRequest.MembershipRequestSummaryResponse;
import com.thienpm.footballclub.membership.entity.MembershipRequest;
import com.thienpm.footballclub.membership.enums.MembershipRequestStatus;
import com.thienpm.footballclub.user.dto.AdminDashboardSummaryResponse;
import com.thienpm.footballclub.user.enums.AccountStatus;
import jakarta.persistence.LockModeType;
import org.jspecify.annotations.NonNull;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import org.jspecify.annotations.Nullable;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface MembershipRequestRepository
        extends JpaRepository<MembershipRequest, Long>,
        JpaSpecificationExecutor<MembershipRequest> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT mr
        FROM MembershipRequest mr
        WHERE mr.user.id = :userId
          AND mr.status = :status
        """)
    Optional<MembershipRequest> findByUser_IdAndStatusForUpdate(
            Long userId,
            MembershipRequestStatus status
    );

    @EntityGraph(attributePaths = {"reviewedBy"})
    Page<MembershipRequest> findByUser_Id(
            Long userId,
            Pageable pageable
    );

    @Override
    @EntityGraph(attributePaths = {"user"})
    @NonNull
    Page<MembershipRequest> findAll(
            @Nullable Specification<MembershipRequest> spec,
            @NonNull Pageable pageable
    );

    @EntityGraph(attributePaths = {"user", "reviewedBy"})
    Optional<MembershipRequest> findWithDetailsById(Long membershipRequestId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @EntityGraph(attributePaths = {"user"})
    @Query("""
        SELECT mr
        FROM MembershipRequest mr
        WHERE mr.id = :membershipRequestId
        """)
    Optional<MembershipRequest> findByIdForUpdate(@Param("membershipRequestId") Long membershipRequestId);


    @EntityGraph(attributePaths = "user")
    List<MembershipRequest> findAllWithUserByIdIn(Collection<Long> ids);

    @Query("""
    SELECT new com.thienpm.footballclub.membership.dto.membershipRequest.MembershipRequestSummaryResponse(
        COUNT(mp),
        COALESCE(SUM(
            CASE WHEN mp.status = :pendingStatus THEN 1L ELSE 0L END
        ), 0L),
        COALESCE(SUM(
            CASE WHEN mp.status IN :processedStates THEN 1L ELSE 0L END
        ), 0L)
    )
    FROM MembershipRequest mp
    """)
    MembershipRequestSummaryResponse getMembershipRequestSummary(
            @Param("pendingStatus") MembershipRequestStatus pendingStatus,
            @Param("processedStates") Collection<MembershipRequestStatus> processedStates
    );
}
