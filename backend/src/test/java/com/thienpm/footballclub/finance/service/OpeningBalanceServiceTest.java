package com.thienpm.footballclub.finance.service;

import com.thienpm.footballclub.audit.enums.AuditAction;
import com.thienpm.footballclub.audit.enums.AuditTargetType;
import com.thienpm.footballclub.audit.service.AuditRecordService;
import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.finance.dto.openingbalance.CancelOpeningBalanceRequest;
import com.thienpm.footballclub.finance.dto.openingbalance.CreateOpeningBalanceRequest;
import com.thienpm.footballclub.finance.dto.openingbalance.OpeningBalanceResponse;
import com.thienpm.footballclub.finance.entity.Contribution;
import com.thienpm.footballclub.finance.enums.contribution.ContributionStatus;
import com.thienpm.footballclub.finance.enums.contribution.ContributionType;
import com.thienpm.footballclub.finance.repository.ContributionRepository;
import com.thienpm.footballclub.user.entity.User;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.dao.DataIntegrityViolationException;

import java.util.Optional;

import static com.thienpm.footballclub.finance.testsupport.BusinessAssertions.assertBusinessError;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class OpeningBalanceServiceTest {

    private static final Long MANAGER_ID = 1L;

    @Mock
    private ContributionRepository contributionRepository;

    @Mock
    private FinanceAccessPolicy accessPolicy;

    @Mock
    private AuditRecordService auditRecordService;

    @Mock
    private EntityManager entityManager;

    @InjectMocks
    private OpeningBalanceService service;

    private User manager;

    @BeforeEach
    void setUp() {
        manager = mock(User.class);
        when(manager.getDisplayName()).thenReturn("Quản lý A");
        when(accessPolicy.requireManager(MANAGER_ID)).thenReturn(manager);
    }

    // ===== create =====

    @Test
    void create_savesConfirmedBalanceWithoutCampaignAndContributor() {
        when(contributionRepository.existsByContributionTypeAndStatus(
                ContributionType.OPENING_BALANCE, ContributionStatus.CONFIRMED
        )).thenReturn(false);

        OpeningBalanceResponse response = service.create(
                MANAGER_ID,
                new CreateOpeningBalanceRequest(1_000_000L, "  Số dư đầu kỳ  ")
        );

        ArgumentCaptor<Contribution> saved =
                ArgumentCaptor.forClass(Contribution.class);
        verify(contributionRepository).saveAndFlush(saved.capture());

        Contribution balance = saved.getValue();
        assertThat(balance.getContributionType())
                .isEqualTo(ContributionType.OPENING_BALANCE);
        assertThat(balance.getStatus()).isEqualTo(ContributionStatus.CONFIRMED);
        assertThat(balance.getAmount()).isEqualTo(1_000_000L);
        assertThat(balance.getNote()).isEqualTo("Số dư đầu kỳ");
        assertThat(balance.getCampaign()).isNull();
        assertThat(balance.getContributor()).isNull();
        assertThat(balance.getCreatedBy()).isSameAs(manager);
        assertThat(balance.getConfirmedAt()).isNotNull();

        assertThat(response.status()).isEqualTo(ContributionStatus.CONFIRMED);
        assertThat(response.createdByName()).isEqualTo("Quản lý A");

        verify(auditRecordService).record(
                eq(manager),
                eq(AuditAction.OPENING_BALANCE_CREATED),
                eq(AuditTargetType.CONTRIBUTION),
                any(), any(), any(), any()
        );
    }

    @Test
    void create_blankNoteIsStoredAsNull() {
        service.create(
                MANAGER_ID,
                new CreateOpeningBalanceRequest(500_000L, "   ")
        );

        ArgumentCaptor<Contribution> saved =
                ArgumentCaptor.forClass(Contribution.class);
        verify(contributionRepository).saveAndFlush(saved.capture());

        assertThat(saved.getValue().getNote()).isNull();
    }

    @Test
    void create_rejectsWhenAnActiveOpeningBalanceAlreadyExists() {
        when(contributionRepository.existsByContributionTypeAndStatus(
                ContributionType.OPENING_BALANCE, ContributionStatus.CONFIRMED
        )).thenReturn(true);

        assertBusinessError(
                () -> service.create(
                        MANAGER_ID,
                        new CreateOpeningBalanceRequest(1_000_000L, null)
                ),
                BusinessErrorCode.OPENING_BALANCE_ALREADY_EXISTS
        );

        verify(contributionRepository, never()).saveAndFlush(any());
        verifyNoInteractions(auditRecordService);
    }

    @Test
    void create_mapsConcurrentInsertToAlreadyExists() {
        // Hai request đồng thời: pre-check đều thấy chưa có, ràng buộc DB chặn bản thứ hai.
        when(contributionRepository.existsByContributionTypeAndStatus(
                ContributionType.OPENING_BALANCE, ContributionStatus.CONFIRMED
        )).thenReturn(false);
        doThrow(new DataIntegrityViolationException(
                "Duplicate entry for key 'uk_contributions_one_active_opening_balance'"
        )).when(contributionRepository).saveAndFlush(any(Contribution.class));

        assertBusinessError(
                () -> service.create(
                        MANAGER_ID,
                        new CreateOpeningBalanceRequest(1_000_000L, null)
                ),
                BusinessErrorCode.OPENING_BALANCE_ALREADY_EXISTS
        );

        verifyNoInteractions(auditRecordService);
    }

    @Test
    void create_rethrowsOtherIntegrityViolations() {
        doThrow(new DataIntegrityViolationException("some other constraint"))
                .when(contributionRepository).saveAndFlush(any(Contribution.class));

        org.assertj.core.api.Assertions.assertThatThrownBy(() -> service.create(
                MANAGER_ID,
                new CreateOpeningBalanceRequest(1_000_000L, null)
        )).isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void create_rejectsNonManager() {
        when(accessPolicy.requireManager(2L))
                .thenThrow(new BusinessException(BusinessErrorCode.FORBIDDEN));

        assertBusinessError(
                () -> service.create(
                        2L,
                        new CreateOpeningBalanceRequest(1_000_000L, null)
                ),
                BusinessErrorCode.FORBIDDEN
        );

        verifyNoInteractions(contributionRepository);
    }

    // ===== cancel =====

    private Contribution confirmedBalance(Long id) {
        Contribution balance = new Contribution();
        balance.setId(id);
        balance.setContributionType(ContributionType.OPENING_BALANCE);
        balance.setStatus(ContributionStatus.CONFIRMED);
        balance.setAmount(1_000_000L);
        balance.setCreatedBy(manager);
        return balance;
    }

    @Test
    void cancel_marksCancelledWithTrimmedReason_andAudits() {
        Contribution balance = confirmedBalance(77L);
        when(contributionRepository.findByIdAndTypeForUpdate(
                77L, ContributionType.OPENING_BALANCE
        )).thenReturn(Optional.of(balance));

        OpeningBalanceResponse response = service.cancel(
                MANAGER_ID,
                77L,
                new CancelOpeningBalanceRequest("  Nhập sai số tiền  ")
        );

        assertThat(balance.getStatus()).isEqualTo(ContributionStatus.CANCELLED);
        assertThat(balance.getCancellationReason()).isEqualTo("Nhập sai số tiền");
        assertThat(response.status()).isEqualTo(ContributionStatus.CANCELLED);

        verify(auditRecordService).record(
                eq(manager),
                eq(AuditAction.OPENING_BALANCE_CANCELLED),
                eq(AuditTargetType.CONTRIBUTION),
                eq(77L),
                any(),
                eq("Nhập sai số tiền"),
                any()
        );
    }

    @Test
    void cancel_rejectsWhenAlreadyCancelled() {
        Contribution balance = confirmedBalance(77L);
        balance.setStatus(ContributionStatus.CANCELLED);
        when(contributionRepository.findByIdAndTypeForUpdate(
                77L, ContributionType.OPENING_BALANCE
        )).thenReturn(Optional.of(balance));

        assertBusinessError(
                () -> service.cancel(
                        MANAGER_ID, 77L, new CancelOpeningBalanceRequest("x")
                ),
                BusinessErrorCode.OPENING_BALANCE_NOT_CANCELLABLE
        );

        verifyNoInteractions(auditRecordService);
    }

    @Test
    void cancel_rejectsWhenIdIsNotAnOpeningBalance() {
        // Query lọc theo loại OPENING_BALANCE nên id của khoản NORMAL không tìm thấy.
        when(contributionRepository.findByIdAndTypeForUpdate(
                5L, ContributionType.OPENING_BALANCE
        )).thenReturn(Optional.empty());

        assertBusinessError(
                () -> service.cancel(
                        MANAGER_ID, 5L, new CancelOpeningBalanceRequest("x")
                ),
                BusinessErrorCode.OPENING_BALANCE_NOT_FOUND
        );
    }

    // ===== getCurrent =====

    @Test
    void getCurrent_returnsNull_whenNoActiveOpeningBalance() {
        when(contributionRepository.findFirstByContributionTypeAndStatus(
                ContributionType.OPENING_BALANCE, ContributionStatus.CONFIRMED
        )).thenReturn(Optional.empty());

        assertThat(service.getCurrent(MANAGER_ID)).isNull();
    }

    @Test
    void getCurrent_returnsTheActiveOpeningBalance() {
        when(contributionRepository.findFirstByContributionTypeAndStatus(
                ContributionType.OPENING_BALANCE, ContributionStatus.CONFIRMED
        )).thenReturn(Optional.of(confirmedBalance(77L)));

        OpeningBalanceResponse response = service.getCurrent(MANAGER_ID);

        assertThat(response.id()).isEqualTo(77L);
        assertThat(response.amount()).isEqualTo(1_000_000L);
    }
}
