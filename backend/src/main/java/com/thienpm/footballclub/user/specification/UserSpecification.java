package com.thienpm.footballclub.user.specification;

import com.thienpm.footballclub.user.dto.UserFilterRequest;
import com.thienpm.footballclub.user.entity.User;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;

public final class UserSpecification {

    private UserSpecification() {
    }

    public static Specification<User> filter(UserFilterRequest request) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            // Tìm kiếm theo email, displayName
            if (request.getKeyword() != null
                    && !request.getKeyword().isBlank()) {

                String keyword = "%"
                        + request.getKeyword().trim().toLowerCase()
                        + "%";

                Predicate email = cb.like(
                        cb.lower(root.get("email")),
                        keyword
                );

                Predicate displayName = cb.like(
                        cb.lower(root.get("displayName")),
                        keyword
                );

                predicates.add(cb.or(email, displayName));
            }

            // Lọc theo role
            if (request.getRole() != null
                    && !request.getRole().isBlank()) {

                predicates.add(
                        cb.equal(
                                root.get("role").get("name"),
                                request.getRole().trim().toUpperCase()
                        )
                );
            }

            // Lọc theo account status
            if (request.getAccountStatus() != null) {
                predicates.add(
                        cb.equal(root.get("accountStatus"), request.getAccountStatus())
                );
            }

            // Lọc theo verify email
            if (request.getEmailVerified() != null) {
                predicates.add(
                        cb.equal(root.get("emailVerified"), request.getEmailVerified())
                );
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
