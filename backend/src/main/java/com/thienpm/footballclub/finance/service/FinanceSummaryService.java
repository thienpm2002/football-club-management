package com.thienpm.footballclub.finance.service;

import com.thienpm.footballclub.finance.dto.summary.FinanceSummaryResponse;
import com.thienpm.footballclub.finance.enums.contribution.ContributionStatus;
import com.thienpm.footballclub.finance.enums.contribution.ContributionType;
import com.thienpm.footballclub.finance.repository.ConfirmedContributionTotal;
import com.thienpm.footballclub.finance.repository.ContributionRepository;
import com.thienpm.footballclub.finance.repository.ExpenseRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Slf4j
@Service
@RequiredArgsConstructor
public class FinanceSummaryService {

    private final ContributionRepository contributionRepository;
    private final ExpenseRepository expenseRepository;
    private final FinanceAccessPolicy accessPolicy;

    /**
     * Quỹ hiện tại = (Contribution CONFIRMED, gồm OPENING_BALANCE) - Expense.
     * Không cộng Payment để tránh đếm trùng.
     * readOnly + một transaction: các truy vấn đọc cùng một ảnh chụp dữ liệu,
     * nên số thu và số chi không lệch nhau khi có giao dịch xen vào.
     */
    @Transactional(readOnly = true)
    public FinanceSummaryResponse getSummary(Long userId) {
        accessPolicy.requireViewer(userId);

        long openingBalance = 0;
        long contributionIncome = 0;
        long confirmedContributionCount = 0;

        for (ConfirmedContributionTotal row
                : contributionRepository.summarizeByStatus(ContributionStatus.CONFIRMED)) {

            if (row.getContributionType() == ContributionType.OPENING_BALANCE) {
                openingBalance += row.getTotalAmount();
            } else {
                contributionIncome += row.getTotalAmount();
                confirmedContributionCount += row.getTotalCount();
            }
        }

        long totalIncome = openingBalance + contributionIncome;
        long totalExpense = expenseRepository.sumAllAmount();
        long currentBalance = totalIncome - totalExpense;

        if (currentBalance < 0) {
            log.warn("[FINANCE] Số dư quỹ âm. totalIncome={}, totalExpense={}, balance={}",
                    totalIncome, totalExpense, currentBalance);
        }

        return new FinanceSummaryResponse(
                openingBalance,
                contributionIncome,
                totalIncome,
                totalExpense,
                currentBalance,
                confirmedContributionCount,
                expenseRepository.count(),
                LocalDateTime.now()
        );
    }
}