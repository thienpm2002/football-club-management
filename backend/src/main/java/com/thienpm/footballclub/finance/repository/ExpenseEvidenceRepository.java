package com.thienpm.footballclub.finance.repository;

import com.thienpm.footballclub.finance.entity.ExpenseEvidence;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ExpenseEvidenceRepository extends JpaRepository<ExpenseEvidence, Long> {

    List<ExpenseEvidence> findByExpense_IdOrderByCreatedAtAscIdAsc(Long expenseId);

    Optional<ExpenseEvidence> findByIdAndExpense_Id(Long id, Long expenseId);

    long countByExpense_Id(Long expenseId);

    boolean existsByStorageKey(String storageKey);

    @Query("""
            SELECT e.expense.id AS expenseId, COUNT(e) AS total
            FROM ExpenseEvidence e
            WHERE e.expense.id IN :expenseIds
            GROUP BY e.expense.id
            """)
    List<ExpenseEvidenceCount> countByExpenseIds(
            @Param("expenseIds") Collection<Long> expenseIds
    );
}
