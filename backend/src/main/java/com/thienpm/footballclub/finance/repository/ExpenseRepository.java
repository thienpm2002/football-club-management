package com.thienpm.footballclub.finance.repository;

import com.thienpm.footballclub.finance.entity.Expense;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface ExpenseRepository
        extends JpaRepository<Expense, Long>, JpaSpecificationExecutor<Expense> {

    @Override
    @EntityGraph(attributePaths = {"paidBy"})
    Page<Expense> findAll(Specification<Expense> spec, Pageable pageable);

    @EntityGraph(attributePaths = {"paidBy", "createdBy"})
    Optional<Expense> findWithDetailsById(Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @EntityGraph(attributePaths = {"paidBy", "createdBy"})
    @Query("SELECT e FROM Expense e WHERE e.id = :id")
    Optional<Expense> findWithDetailsByIdForUpdate(@Param("id") Long id);

    @Query("SELECT COALESCE(SUM(e.amount), 0L) FROM Expense e")
    Long sumAllAmount();
}
