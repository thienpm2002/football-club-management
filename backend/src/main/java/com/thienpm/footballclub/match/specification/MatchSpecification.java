package com.thienpm.footballclub.match.specification;

import com.thienpm.footballclub.match.dto.MatchFilterRequest;
import com.thienpm.footballclub.match.entity.Match;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;

public final class MatchSpecification {

    private MatchSpecification() {
    }

    public static Specification<Match> filter(Long eventId, MatchFilterRequest request) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            predicates.add(cb.equal(root.get("event").get("id"), eventId));

            if (request.getKeyword() != null && !request.getKeyword().isBlank()) {
                String keyword = "%" + request.getKeyword().trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("teamAName")), keyword),
                        cb.like(cb.lower(root.get("teamBName")), keyword)));
            }

            if (request.getStatus() != null) {
                predicates.add(cb.equal(root.get("status"), request.getStatus()));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
