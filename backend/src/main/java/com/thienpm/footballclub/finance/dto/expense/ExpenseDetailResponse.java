package com.thienpm.footballclub.finance.dto.expense;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record ExpenseDetailResponse(
        Long id,
        String name,
        String description,
        Long amount,
        LocalDate expenseDate,
        ExpenseUserSummary paidBy,
        ExpenseUserSummary createdBy,
        List<ExpenseEvidenceResponse> evidences,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
