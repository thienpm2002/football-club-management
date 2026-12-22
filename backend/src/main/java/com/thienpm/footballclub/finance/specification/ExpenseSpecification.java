package com.thienpm.footballclub.finance.specification;

import com.thienpm.footballclub.finance.dto.expense.ExpenseFilterRequest;
import com.thienpm.footballclub.finance.entity.Expense;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;

public final class ExpenseSpecification {

    private ExpenseSpecification() {
    }

    public static Specification<Expense> filter(ExpenseFilterRequest request) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (request.getKeyword() != null && !request.getKeyword().isBlank()) {
                String keyword = "%" + request.getKeyword().trim().toLowerCase() + "%";
                predicates.add(cb.like(cb.lower(root.get("name")), keyword));
            }

            if (request.getFromDate() != null) {
                predicates.add(cb.greaterThanOrEqualTo(
                        root.get("expenseDate"), request.getFromDate()));
            }

            if (request.getToDate() != null) {
                predicates.add(cb.lessThanOrEqualTo(
                        root.get("expenseDate"), request.getToDate()));
            }

            if (request.getPaidById() != null) {
                predicates.add(cb.equal(
                        root.get("paidBy").get("id"), request.getPaidById()));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
