package com.thienpm.footballclub.finance.specification;

import com.thienpm.footballclub.finance.dto.contribution.ContributionFilterRequest;
import com.thienpm.footballclub.finance.entity.Contribution;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;

public final class ContributionSpecification {

    private ContributionSpecification() {
    }

    public static Specification<Contribution> filter(Long memberId, ContributionFilterRequest request) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            // Chỉ lấy khoản đóng của memberId
            predicates.add(
                    cb.equal(root.get("contributor").get("id"), memberId)
            );

            // Tìm kiếm theo campaign name
            if (request.getKeyword() != null
                    && !request.getKeyword().isBlank()) {

                String keyword = "%"
                        + request.getKeyword().trim().toLowerCase()
                        + "%";

                predicates.add(
                        cb.like(
                                cb.lower(root.get("campaign").get("name")),
                                keyword
                        )
                );
            }

            // Lọc theo status
            if (request.getStatus() != null) {
                predicates.add(
                        cb.equal(root.get("status"), request.getStatus())
                );
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}

