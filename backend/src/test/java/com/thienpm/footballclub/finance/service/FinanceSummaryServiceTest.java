package com.thienpm.footballclub.finance.service;

import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.finance.dto.summary.FinanceSummaryResponse;
import com.thienpm.footballclub.finance.enums.contribution.ContributionStatus;
import com.thienpm.footballclub.finance.enums.contribution.ContributionType;
import com.thienpm.footballclub.finance.repository.ConfirmedContributionTotal;
import com.thienpm.footballclub.finance.repository.ContributionRepository;
import com.thienpm.footballclub.finance.repository.ExpenseRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static com.thienpm.footballclub.finance.testsupport.BusinessAssertions.assertBusinessError;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class FinanceSummaryServiceTest {

    private static final Long USER_ID = 1L;

    @Mock
    private ContributionRepository contributionRepository;

    @Mock
    private ExpenseRepository expenseRepository;

    @Mock
    private FinanceAccessPolicy accessPolicy;

    @InjectMocks
    private FinanceSummaryService service;

    private static ConfirmedContributionTotal row(
            ContributionType type,
            long amount,
            long count
    ) {
        return new ConfirmedContributionTotal() {
            @Override
            public ContributionType getContributionType() {
                return type;
            }

            @Override
            public Long getTotalAmount() {
                return amount;
            }

            @Override
            public Long getTotalCount() {
                return count;
            }
        };
    }

    private void givenConfirmed(ConfirmedContributionTotal... rows) {
        when(contributionRepository.summarizeByStatus(ContributionStatus.CONFIRMED))
                .thenReturn(List.of(rows));
    }

    @Test
    void getSummary_balanceIsOpeningPlusConfirmedContributionsMinusExpenses() {
        givenConfirmed(
                row(ContributionType.OPENING_BALANCE, 1_000_000, 1),
                row(ContributionType.NORMAL, 500_000, 10)
        );
        when(expenseRepository.sumAllAmount()).thenReturn(300_000L);
        when(expenseRepository.count()).thenReturn(3L);

        FinanceSummaryResponse summary = service.getSummary(USER_ID);

        assertThat(summary.openingBalance()).isEqualTo(1_000_000);
        assertThat(summary.contributionIncome()).isEqualTo(500_000);
        assertThat(summary.totalIncome()).isEqualTo(1_500_000);
        assertThat(summary.totalExpense()).isEqualTo(300_000);
        assertThat(summary.currentBalance()).isEqualTo(1_200_000);
        assertThat(summary.confirmedContributionCount()).isEqualTo(10);
        assertThat(summary.expenseCount()).isEqualTo(3);
        assertThat(summary.calculatedAt()).isNotNull();
    }

    @Test
    void getSummary_openingBalanceIsNotCountedAsConfirmedContribution() {
        givenConfirmed(row(ContributionType.OPENING_BALANCE, 1_000_000, 1));
        when(expenseRepository.sumAllAmount()).thenReturn(0L);
        when(expenseRepository.count()).thenReturn(0L);

        FinanceSummaryResponse summary = service.getSummary(USER_ID);

        assertThat(summary.confirmedContributionCount()).isZero();
        assertThat(summary.contributionIncome()).isZero();
        assertThat(summary.currentBalance()).isEqualTo(1_000_000);
    }

    @Test
    void getSummary_balanceCanBeNegative_andIsNotClamped() {
        givenConfirmed(row(ContributionType.NORMAL, 100_000, 2));
        when(expenseRepository.sumAllAmount()).thenReturn(300_000L);
        when(expenseRepository.count()).thenReturn(1L);

        assertThat(service.getSummary(USER_ID).currentBalance())
                .isEqualTo(-200_000);
    }

    @Test
    void getSummary_returnsZeros_whenThereIsNoData() {
        givenConfirmed();
        when(expenseRepository.sumAllAmount()).thenReturn(0L);
        when(expenseRepository.count()).thenReturn(0L);

        FinanceSummaryResponse summary = service.getSummary(USER_ID);

        assertThat(summary.totalIncome()).isZero();
        assertThat(summary.totalExpense()).isZero();
        assertThat(summary.currentBalance()).isZero();
    }

    @Test
    void getSummary_onlyCountsConfirmedStatus() {
        givenConfirmed();
        when(expenseRepository.sumAllAmount()).thenReturn(0L);

        service.getSummary(USER_ID);

        verify(contributionRepository)
                .summarizeByStatus(ContributionStatus.CONFIRMED);
        verify(contributionRepository, never())
                .summarizeByStatus(ContributionStatus.PENDING);
    }

    @Test
    void getSummary_rejectsUsersWhoCannotViewFinance_andReadsNoData() {
        doThrow(new BusinessException(BusinessErrorCode.FORBIDDEN))
                .when(accessPolicy).requireViewer(USER_ID);

        assertBusinessError(
                () -> service.getSummary(USER_ID),
                BusinessErrorCode.FORBIDDEN
        );

        verifyNoInteractions(contributionRepository, expenseRepository);
    }
}
