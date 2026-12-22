package com.thienpm.footballclub.finance.service;

import com.thienpm.footballclub.audit.enums.AuditAction;
import com.thienpm.footballclub.audit.enums.AuditTargetType;
import com.thienpm.footballclub.audit.service.AuditRecordService;
import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.finance.dto.expense.*;
import com.thienpm.footballclub.finance.entity.Expense;
import com.thienpm.footballclub.finance.entity.ExpenseEvidence;
import com.thienpm.footballclub.finance.repository.ExpenseEvidenceRepository;
import com.thienpm.footballclub.finance.repository.ExpenseRepository;
import com.thienpm.footballclub.membership.entity.Membership;
import com.thienpm.footballclub.membership.enums.MembershipStatus;
import com.thienpm.footballclub.membership.repository.MembershipRepository;
import com.thienpm.footballclub.notification.enums.NotificationResourceType;
import com.thienpm.footballclub.notification.enums.NotificationType;
import com.thienpm.footballclub.notification.service.NotificationService;
import com.thienpm.footballclub.storage.*;
import com.thienpm.footballclub.user.entity.User;
import com.thienpm.footballclub.user.repository.UserRepository;
import com.thienpm.footballclub.user.support.AvatarUrlResolver;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Captor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static com.thienpm.footballclub.finance.testsupport.BusinessAssertions.assertBusinessError;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class ExpenseServiceTest {

    private static final Long MANAGER_ID = 1L;
    private static final Long PAYER_ID = 2L;
    private static final Long EXPENSE_ID = 100L;
    private static final long MAX_SIZE = 10L * 1024 * 1024;

    @Mock
    private ExpenseRepository expenseRepository;
    @Mock
    private ExpenseEvidenceRepository evidenceRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private MembershipRepository membershipRepository;
    @Mock
    private StorageService storageService;
    @Mock
    private AvatarUrlResolver avatarUrlResolver;
    @Mock
    private AuditRecordService auditRecordService;
    @Mock
    private NotificationService notificationService;
    @Mock
    private FinanceAccessPolicy accessPolicy;
    @Mock
    private EntityManager entityManager;

    @InjectMocks
    private ExpenseService service;

    @Captor
    private ArgumentCaptor<Map<String, Object>> auditDetails;

    private User manager;
    private User payer;
    private Expense expense;

    private User user(Long id, String displayName) {
        User user = mock(User.class);
        when(user.getId()).thenReturn(id);
        when(user.getDisplayName()).thenReturn(displayName);
        when(user.getEmail()).thenReturn("user" + id + "@club.test");
        return user;
    }

    @BeforeEach
    void setUp() {
        manager = user(MANAGER_ID, "Quản lý A");
        payer = user(PAYER_ID, "Thủ quỹ");

        when(accessPolicy.requireManager(MANAGER_ID)).thenReturn(manager);
        when(accessPolicy.canBePayer(payer)).thenReturn(true);
        when(userRepository.findById(PAYER_ID)).thenReturn(Optional.of(payer));

        expense = new Expense();
        expense.setId(EXPENSE_ID);
        expense.setName("Mua bóng");
        expense.setDescription("Mua 5 quả bóng");
        expense.setAmount(200_000L);
        expense.setExpenseDate(LocalDate.of(2026, 12, 1));
        expense.setPaidBy(payer);
        expense.setCreatedBy(manager);

        when(expenseRepository.findWithDetailsByIdForUpdate(EXPENSE_ID))
                .thenReturn(Optional.of(expense));
        when(expenseRepository.findWithDetailsById(EXPENSE_ID))
                .thenReturn(Optional.of(expense));
        when(expenseRepository.existsById(EXPENSE_ID)).thenReturn(true);
        when(expenseRepository.saveAndFlush(any(Expense.class)))
                .thenAnswer(invocation -> {
                    Expense saved = invocation.getArgument(0);
                    saved.setId(EXPENSE_ID);
                    return saved;
                });

        when(evidenceRepository.saveAndFlush(any(ExpenseEvidence.class)))
                .thenAnswer(invocation -> {
                    ExpenseEvidence saved = invocation.getArgument(0);
                    saved.setId(7L);
                    return saved;
                });
    }

    @AfterEach
    void cleanUpTransactionSynchronization() {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }

    // =====================================================
    // createExpense
    // =====================================================

    private CreateExpenseRequest createRequest(String name, Long paidById) {
        return new CreateExpenseRequest(
                name, "  Mua 5 quả bóng  ", 200_000L,
                LocalDate.of(2026, 12, 1), paidById
        );
    }

    @Test
    void createExpense_savesTrimmedExpense_andAudits() {
        ExpenseDetailResponse response =
                service.createExpense(MANAGER_ID, createRequest("  Mua bóng  ", PAYER_ID));

        ArgumentCaptor<Expense> saved = ArgumentCaptor.forClass(Expense.class);
        verify(expenseRepository).saveAndFlush(saved.capture());

        Expense created = saved.getValue();
        assertThat(created.getName()).isEqualTo("Mua bóng");
        assertThat(created.getDescription()).isEqualTo("Mua 5 quả bóng");
        assertThat(created.getAmount()).isEqualTo(200_000L);
        assertThat(created.getPaidBy()).isSameAs(payer);
        assertThat(created.getCreatedBy()).isSameAs(manager);

        assertThat(response.id()).isEqualTo(EXPENSE_ID);
        assertThat(response.evidences()).isEmpty();

        verify(auditRecordService).record(
                eq(manager), eq(AuditAction.EXPENSE_CREATED),
                eq(AuditTargetType.EXPENSE), eq(EXPENSE_ID),
                any(), isNull(), auditDetails.capture()
        );
        assertThat(auditDetails.getValue())
                .containsEntry("amount", 200_000L)
                .containsEntry("paidById", PAYER_ID);
    }

    @Test
    void createExpense_notifiesActiveMembersExceptTheManager() {
        User otherMember = user(3L, "Thành viên B");
        Membership managerMembership = mock(Membership.class);
        when(managerMembership.getUser()).thenReturn(manager);
        Membership otherMembership = mock(Membership.class);
        when(otherMembership.getUser()).thenReturn(otherMember);
        when(membershipRepository.findAllWithUserByStatus(MembershipStatus.ACTIVE))
                .thenReturn(List.of(managerMembership, otherMembership));

        service.createExpense(MANAGER_ID, createRequest("Mua bóng", PAYER_ID));

        verify(notificationService).createNotifications(
                argThat(recipients -> recipients.size() == 1
                        && recipients.contains(otherMember)),
                eq(manager),
                eq(NotificationType.EXPENSE_CREATED),
                eq("Khoản chi mới"),
                argThat((String message) ->
                        message.contains("Quản lý A") && message.contains("Mua bóng")),
                eq(NotificationResourceType.EXPENSE),
                eq(EXPENSE_ID)
        );
    }

    @Test
    void createExpense_doesNotNotify_whenThereIsNobodyElseToNotify() {
        Membership managerMembership = mock(Membership.class);
        when(managerMembership.getUser()).thenReturn(manager);
        when(membershipRepository.findAllWithUserByStatus(MembershipStatus.ACTIVE))
                .thenReturn(List.of(managerMembership));

        service.createExpense(MANAGER_ID, createRequest("Mua bóng", PAYER_ID));

        verify(notificationService, never()).createNotifications(
                any(), any(), any(), any(), any(), any(), any()
        );
    }

    @Test
    void createExpense_rejectsPayerWhoDoesNotExist() {
        when(userRepository.findById(999L)).thenReturn(Optional.empty());

        assertBusinessError(
                () -> service.createExpense(MANAGER_ID, createRequest("Mua bóng", 999L)),
                BusinessErrorCode.EXPENSE_PAYER_INVALID
        );
        verify(expenseRepository, never()).saveAndFlush(any());
        verifyNoInteractions(notificationService);
    }

    @Test
    void createExpense_rejectsPayerWhoIsNotAnActiveMember() {
        when(accessPolicy.canBePayer(payer)).thenReturn(false);

        assertBusinessError(
                () -> service.createExpense(MANAGER_ID, createRequest("Mua bóng", PAYER_ID)),
                BusinessErrorCode.EXPENSE_PAYER_INVALID
        );
        verify(expenseRepository, never()).saveAndFlush(any());
    }

    @Test
    void createExpense_rejectsNonManager() {
        when(accessPolicy.requireManager(9L))
                .thenThrow(new BusinessException(BusinessErrorCode.FORBIDDEN));

        assertBusinessError(
                () -> service.createExpense(9L, createRequest("Mua bóng", PAYER_ID)),
                BusinessErrorCode.FORBIDDEN
        );
        verifyNoInteractions(expenseRepository, userRepository, notificationService);
    }

    // =====================================================
    // updateExpense (PATCH: trường null thì giữ nguyên)
    // =====================================================

    @Test
    void updateExpense_changesOnlyProvidedFields_andAuditsOnlyThose() {
        service.updateExpense(
                MANAGER_ID, EXPENSE_ID,
                new UpdateExpenseRequest(null, null, 250_000L, null, null)
        );

        assertThat(expense.getAmount()).isEqualTo(250_000L);
        assertThat(expense.getName()).isEqualTo("Mua bóng");
        assertThat(expense.getDescription()).isEqualTo("Mua 5 quả bóng");

        verify(auditRecordService).record(
                eq(manager), eq(AuditAction.EXPENSE_UPDATED),
                eq(AuditTargetType.EXPENSE), eq(EXPENSE_ID),
                any(), isNull(), auditDetails.capture()
        );
        assertThat(auditDetails.getValue()).containsOnlyKeys("amount");
    }

    @Test
    void updateExpense_trimsNameAndChangesPayer() {
        User newPayer = user(3L, "Thành viên B");
        when(userRepository.findById(3L)).thenReturn(Optional.of(newPayer));
        when(accessPolicy.canBePayer(newPayer)).thenReturn(true);

        service.updateExpense(
                MANAGER_ID, EXPENSE_ID,
                new UpdateExpenseRequest("  Mua lưới  ", null, null, null, 3L)
        );

        assertThat(expense.getName()).isEqualTo("Mua lưới");
        assertThat(expense.getPaidBy()).isSameAs(newPayer);

        verify(auditRecordService).record(
                any(), eq(AuditAction.EXPENSE_UPDATED), any(),
                any(), any(), any(), auditDetails.capture()
        );
        assertThat(auditDetails.getValue()).containsOnlyKeys("name", "paidById");
    }

    @Test
    void updateExpense_withNoRealChange_doesNotSaveOrAudit() {
        service.updateExpense(
                MANAGER_ID, EXPENSE_ID,
                new UpdateExpenseRequest(
                        "Mua bóng", "Mua 5 quả bóng", 200_000L,
                        LocalDate.of(2026, 12, 1), PAYER_ID
                )
        );

        verify(expenseRepository, never()).saveAndFlush(any());
        verifyNoInteractions(auditRecordService);
    }

    @Test
    void updateExpense_rejectsInvalidNewPayer_withoutSaving() {
        User outsider = user(4L, "Người ngoài");
        when(userRepository.findById(4L)).thenReturn(Optional.of(outsider));
        when(accessPolicy.canBePayer(outsider)).thenReturn(false);

        assertBusinessError(
                () -> service.updateExpense(
                        MANAGER_ID, EXPENSE_ID,
                        new UpdateExpenseRequest(null, null, null, null, 4L)
                ),
                BusinessErrorCode.EXPENSE_PAYER_INVALID
        );
        verify(expenseRepository, never()).saveAndFlush(any());
    }

    @Test
    void updateExpense_unknownExpense_isNotFound() {
        when(expenseRepository.findWithDetailsByIdForUpdate(999L))
                .thenReturn(Optional.empty());

        assertBusinessError(
                () -> service.updateExpense(
                        MANAGER_ID, 999L,
                        new UpdateExpenseRequest(null, null, 1L, null, null)
                ),
                BusinessErrorCode.EXPENSE_NOT_FOUND
        );
    }

    // =====================================================
    // createEvidenceUploadTicket
    // =====================================================

    @Test
    void createEvidenceUploadTicket_requestsPrivateImageUploadInExpenseFolder() {
        UploadTicket ticket = new UploadTicket(
                "key", "POST", "https://upload.test", Map.of(), Map.of()
        );
        when(storageService.createUploadTicket(any(UploadRequest.class)))
                .thenReturn(ticket);

        UploadTicket result = service.createEvidenceUploadTicket(
                MANAGER_ID, EXPENSE_ID,
                new CreateEvidenceUploadTicketRequest("image/png", 500_000L)
        );

        assertThat(result).isSameAs(ticket);

        ArgumentCaptor<UploadRequest> request =
                ArgumentCaptor.forClass(UploadRequest.class);
        verify(storageService).createUploadTicket(request.capture());

        assertThat(request.getValue().key())
                .startsWith("expense-evidences/" + EXPENSE_ID + "/");
        assertThat(request.getValue().kind()).isEqualTo(MediaKind.IMAGE);
        assertThat(request.getValue().visibility())
                .isEqualTo(StorageVisibility.PRIVATE);
        assertThat(request.getValue().contentType()).isEqualTo("image/png");
        assertThat(request.getValue().allowedContentTypes())
                .containsExactlyInAnyOrder("image/jpeg", "image/png", "image/webp");
    }

    @Test
    void createEvidenceUploadTicket_acceptsFileExactlyAtTheSizeLimit() {
        service.createEvidenceUploadTicket(
                MANAGER_ID, EXPENSE_ID,
                new CreateEvidenceUploadTicketRequest("image/jpeg", MAX_SIZE)
        );

        verify(storageService).createUploadTicket(any(UploadRequest.class));
    }

    @Test
    void createEvidenceUploadTicket_rejectsFileOverTheSizeLimit() {
        assertBusinessError(
                () -> service.createEvidenceUploadTicket(
                        MANAGER_ID, EXPENSE_ID,
                        new CreateEvidenceUploadTicketRequest("image/jpeg", MAX_SIZE + 1)
                ),
                BusinessErrorCode.EXPENSE_EVIDENCE_TOO_LARGE
        );
        verifyNoInteractions(storageService);
    }

    @Test
    void createEvidenceUploadTicket_rejectsUnsupportedFileType() {
        assertBusinessError(
                () -> service.createEvidenceUploadTicket(
                        MANAGER_ID, EXPENSE_ID,
                        new CreateEvidenceUploadTicketRequest("application/pdf", 1_000L)
                ),
                BusinessErrorCode.EXPENSE_EVIDENCE_INVALID_TYPE
        );
        verifyNoInteractions(storageService);
    }

    @Test
    void createEvidenceUploadTicket_rejectsWhenTenEvidencesAlreadyExist() {
        when(evidenceRepository.countByExpense_Id(EXPENSE_ID)).thenReturn(10L);

        assertBusinessError(
                () -> service.createEvidenceUploadTicket(
                        MANAGER_ID, EXPENSE_ID,
                        new CreateEvidenceUploadTicketRequest("image/jpeg", 1_000L)
                ),
                BusinessErrorCode.EXPENSE_EVIDENCE_LIMIT_EXCEEDED
        );
        verifyNoInteractions(storageService);
    }

    @Test
    void createEvidenceUploadTicket_unknownExpense_isNotFound() {
        when(expenseRepository.existsById(999L)).thenReturn(false);

        assertBusinessError(
                () -> service.createEvidenceUploadTicket(
                        MANAGER_ID, 999L,
                        new CreateEvidenceUploadTicketRequest("image/jpeg", 1_000L)
                ),
                BusinessErrorCode.EXPENSE_NOT_FOUND
        );
    }

    // =====================================================
    // addEvidence
    // =====================================================

    private String validKey() {
        return StorageKeys.newExpenseEvidenceKey(EXPENSE_ID);
    }

    private void givenUploaded(String key, String contentType, long size) {
        when(storageService.stat(key, MediaKind.IMAGE, StorageVisibility.PRIVATE))
                .thenReturn(Optional.of(
                        new StoredObject(size, contentType, 800, 600, null)
                ));
    }

    private void verifyUploadedFileDiscarded(String key) {
        verify(storageService)
                .delete(key, MediaKind.IMAGE, StorageVisibility.PRIVATE);
        verify(evidenceRepository, never()).saveAndFlush(any());
    }

    @Test
    void addEvidence_storesFactsReportedByTheStorageNotByTheClient() {
        String key = validKey();
        givenUploaded(key, "image/jpeg", 1_234_567L);

        ExpenseEvidenceResponse response = service.addEvidence(
                MANAGER_ID, EXPENSE_ID, new AddExpenseEvidenceRequest("  " + key + "  ")
        );

        ArgumentCaptor<ExpenseEvidence> saved =
                ArgumentCaptor.forClass(ExpenseEvidence.class);
        verify(evidenceRepository).saveAndFlush(saved.capture());

        ExpenseEvidence evidence = saved.getValue();
        assertThat(evidence.getStorageKey()).isEqualTo(key);
        assertThat(evidence.getContentType()).isEqualTo("image/jpeg");
        assertThat(evidence.getSizeBytes()).isEqualTo(1_234_567L);
        assertThat(evidence.getWidth()).isEqualTo(800);
        assertThat(evidence.getHeight()).isEqualTo(600);
        assertThat(evidence.getExpense()).isSameAs(expense);
        assertThat(evidence.getUploadedBy()).isSameAs(manager);

        assertThat(response.id()).isEqualTo(7L);
        assertThat(response.contentType()).isEqualTo("image/jpeg");

        verify(auditRecordService).record(
                eq(manager), eq(AuditAction.EXPENSE_EVIDENCE_ADDED),
                eq(AuditTargetType.EXPENSE), eq(EXPENSE_ID),
                any(), isNull(), any()
        );
        verify(storageService, never()).delete(anyString(), any(), any());
    }

    @Test
    void addEvidence_acceptsFileExactlyAtTheSizeLimit() {
        String key = validKey();
        givenUploaded(key, "image/webp", MAX_SIZE);

        service.addEvidence(MANAGER_ID, EXPENSE_ID, new AddExpenseEvidenceRequest(key));

        verify(evidenceRepository).saveAndFlush(any(ExpenseEvidence.class));
    }

    @Test
    void addEvidence_rejectsKeyBelongingToAnotherExpense() {
        assertBusinessError(
                () -> service.addEvidence(
                        MANAGER_ID, EXPENSE_ID,
                        new AddExpenseEvidenceRequest(
                                StorageKeys.newExpenseEvidenceKey(999L)
                        )
                ),
                BusinessErrorCode.INVALID_FILE
        );
        verifyNoInteractions(storageService);
    }

    @Test
    void addEvidence_rejectsMalformedKey() {
        assertBusinessError(
                () -> service.addEvidence(
                        MANAGER_ID, EXPENSE_ID, new AddExpenseEvidenceRequest("../etc/passwd")
                ),
                BusinessErrorCode.INVALID_FILE
        );
        verifyNoInteractions(storageService);
    }

    @Test
    void addEvidence_rejectsKeyThatWasAlreadyAdded() {
        String key = validKey();
        when(evidenceRepository.existsByStorageKey(key)).thenReturn(true);

        assertBusinessError(
                () -> service.addEvidence(
                        MANAGER_ID, EXPENSE_ID, new AddExpenseEvidenceRequest(key)
                ),
                BusinessErrorCode.EXPENSE_EVIDENCE_ALREADY_ADDED
        );
        verifyNoInteractions(storageService);
    }

    @Test
    void addEvidence_rejectsWhenFileWasNeverUploaded() {
        String key = validKey();
        when(storageService.stat(key, MediaKind.IMAGE, StorageVisibility.PRIVATE))
                .thenReturn(Optional.empty());

        assertBusinessError(
                () -> service.addEvidence(
                        MANAGER_ID, EXPENSE_ID, new AddExpenseEvidenceRequest(key)
                ),
                BusinessErrorCode.FILE_NOT_UPLOADED
        );
        verify(evidenceRepository, never()).saveAndFlush(any());
    }

    @Test
    void addEvidence_whenLimitReachedAfterUpload_discardsTheUploadedFile() {
        String key = validKey();
        givenUploaded(key, "image/jpeg", 1_000L);
        when(evidenceRepository.countByExpense_Id(EXPENSE_ID)).thenReturn(10L);

        assertBusinessError(
                () -> service.addEvidence(
                        MANAGER_ID, EXPENSE_ID, new AddExpenseEvidenceRequest(key)
                ),
                BusinessErrorCode.EXPENSE_EVIDENCE_LIMIT_EXCEEDED
        );
        verifyUploadedFileDiscarded(key);
    }

    @Test
    void addEvidence_withWrongRealContentType_discardsTheUploadedFile() {
        String key = validKey();
        givenUploaded(key, "application/pdf", 1_000L);

        assertBusinessError(
                () -> service.addEvidence(
                        MANAGER_ID, EXPENSE_ID, new AddExpenseEvidenceRequest(key)
                ),
                BusinessErrorCode.EXPENSE_EVIDENCE_INVALID_TYPE
        );
        verifyUploadedFileDiscarded(key);
    }

    @Test
    void addEvidence_withUnknownContentType_discardsTheUploadedFile() {
        String key = validKey();
        givenUploaded(key, null, 1_000L);

        assertBusinessError(
                () -> service.addEvidence(
                        MANAGER_ID, EXPENSE_ID, new AddExpenseEvidenceRequest(key)
                ),
                BusinessErrorCode.EXPENSE_EVIDENCE_INVALID_TYPE
        );
        verifyUploadedFileDiscarded(key);
    }

    @Test
    void addEvidence_whenRealFileIsTooLarge_discardsTheUploadedFile() {
        String key = validKey();
        givenUploaded(key, "image/jpeg", MAX_SIZE + 1);

        assertBusinessError(
                () -> service.addEvidence(
                        MANAGER_ID, EXPENSE_ID, new AddExpenseEvidenceRequest(key)
                ),
                BusinessErrorCode.EXPENSE_EVIDENCE_TOO_LARGE
        );
        verifyUploadedFileDiscarded(key);
    }

    @Test
    void addEvidence_rejectsNonManager() {
        when(accessPolicy.requireManager(9L))
                .thenThrow(new BusinessException(BusinessErrorCode.FORBIDDEN));

        assertBusinessError(
                () -> service.addEvidence(
                        9L, EXPENSE_ID, new AddExpenseEvidenceRequest(validKey())
                ),
                BusinessErrorCode.FORBIDDEN
        );
        verifyNoInteractions(storageService, evidenceRepository);
    }

    // =====================================================
    // removeEvidence: file chỉ bị xóa SAU khi transaction commit
    // =====================================================

    @Test
    void removeEvidence_deletesRecordNow_butFileOnlyAfterCommit() {
        String key = validKey();
        ExpenseEvidence evidence = new ExpenseEvidence();
        evidence.setId(7L);
        evidence.setStorageKey(key);
        when(evidenceRepository.findByIdAndExpense_Id(7L, EXPENSE_ID))
                .thenReturn(Optional.of(evidence));

        TransactionSynchronizationManager.initSynchronization();

        service.removeEvidence(MANAGER_ID, EXPENSE_ID, 7L);

        verify(evidenceRepository).delete(evidence);
        verify(auditRecordService).record(
                eq(manager), eq(AuditAction.EXPENSE_EVIDENCE_REMOVED),
                eq(AuditTargetType.EXPENSE), eq(EXPENSE_ID),
                any(), isNull(), any()
        );

        // Chưa commit: file vẫn còn (nếu transaction rollback thì không mất file).
        verify(storageService, never()).delete(anyString(), any(), any());

        TransactionSynchronizationManager.getSynchronizations()
                .forEach(TransactionSynchronization::afterCommit);

        verify(storageService)
                .delete(key, MediaKind.IMAGE, StorageVisibility.PRIVATE);
    }

    @Test
    void removeEvidence_unknownEvidence_isNotFoundAndDeletesNothing() {
        when(evidenceRepository.findByIdAndExpense_Id(999L, EXPENSE_ID))
                .thenReturn(Optional.empty());

        assertBusinessError(
                () -> service.removeEvidence(MANAGER_ID, EXPENSE_ID, 999L),
                BusinessErrorCode.EXPENSE_EVIDENCE_NOT_FOUND
        );

        verify(evidenceRepository, never()).delete(any());
        verifyNoInteractions(storageService);
    }

    @Test
    void removeEvidence_evidenceOfAnotherExpense_isNotFound() {
        // Truy vấn theo cả evidenceId lẫn expenseId: id của khoản chi khác không khớp.
        when(evidenceRepository.findByIdAndExpense_Id(7L, EXPENSE_ID))
                .thenReturn(Optional.empty());

        assertBusinessError(
                () -> service.removeEvidence(MANAGER_ID, EXPENSE_ID, 7L),
                BusinessErrorCode.EXPENSE_EVIDENCE_NOT_FOUND
        );
    }

    @Test
    void removeEvidence_unknownExpense_isNotFound() {
        when(expenseRepository.findWithDetailsByIdForUpdate(999L))
                .thenReturn(Optional.empty());

        assertBusinessError(
                () -> service.removeEvidence(MANAGER_ID, 999L, 7L),
                BusinessErrorCode.EXPENSE_NOT_FOUND
        );
    }
}
