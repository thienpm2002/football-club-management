package com.thienpm.footballclub.membership.specification;

import com.thienpm.footballclub.membership.dto.membershipRequest.MembershipRequestFilter;
import com.thienpm.footballclub.membership.entity.MembershipRequest;
import com.thienpm.footballclub.user.entity.User;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import org.springframework.data.jpa.domain.Specification;
import jakarta.persistence.criteria.Predicate;

import java.util.ArrayList;
import java.util.List;

public class MembershipRequestSpecification {

    private MembershipRequestSpecification() {
    }

    public static Specification<MembershipRequest> filter(
            MembershipRequestFilter request
    ) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (request.getKeyword() != null
                    && !request.getKeyword().isBlank()) {

                Join<MembershipRequest, User> user =
                        root.join("user", JoinType.INNER);

                String keyword = "%"
                        + request.getKeyword().trim().toLowerCase()
                        + "%";

                predicates.add(
                        cb.or(
                                cb.like(
                                        cb.lower(user.get("displayName")),
                                        keyword
                                ),
                                cb.like(
                                        cb.lower(user.get("email")),
                                        keyword
                                )
                        )
                );
            }

            if (request.getStatus() != null) {
                predicates.add(
                        cb.equal(root.get("status"), request.getStatus())
                );
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
