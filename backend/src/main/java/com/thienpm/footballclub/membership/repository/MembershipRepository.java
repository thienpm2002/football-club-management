package com.thienpm.footballclub.membership.repository;

import com.thienpm.footballclub.membership.entity.Membership;
import com.thienpm.footballclub.membership.enums.MembershipStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface MembershipRepository
        extends JpaRepository<Membership, Long> {

    Optional<Membership> findFirstByUser_IdOrderByJoinedAtDescIdDesc(
            Long userId
    );

}
