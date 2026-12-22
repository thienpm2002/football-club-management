package com.thienpm.footballclub.finance.dto.expense;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record ExpenseResponse(
        Long id,
        String name,
        Long amount,
        LocalDate expenseDate,
        ExpenseUserSummary paidBy,
        long evidenceCount,
        LocalDateTime createdAt
) {}
