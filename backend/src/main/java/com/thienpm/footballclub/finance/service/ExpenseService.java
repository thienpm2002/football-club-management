package com.thienpm.footballclub.finance.service;

import com.thienpm.footballclub.audit.dto.AuditTargetSnapshot;
import com.thienpm.footballclub.audit.enums.AuditAction;
import com.thienpm.footballclub.audit.enums.AuditTargetType;
import com.thienpm.footballclub.audit.service.AuditRecordService;
import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.common.util.PaginationHelper;
import com.thienpm.footballclub.finance.dto.expense.*;
import com.thienpm.footballclub.finance.entity.Expense;
import com.thienpm.footballclub.finance.entity.ExpenseEvidence;
import com.thienpm.footballclub.finance.repository.ExpenseEvidenceCount;
import com.thienpm.footballclub.finance.repository.ExpenseEvidenceRepository;
import com.thienpm.footballclub.finance.repository.ExpenseRepository;
import com.thienpm.footballclub.finance.specification.ExpenseSpecification;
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
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.text.NumberFormat;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class ExpenseService {

    private static final int MAX_EVIDENCES_PER_EXPENSE = 10;
    private static final long MAX_EVIDENCE_SIZE_BYTES = 10L * 1024 * 1024;

    private static final Set<String> EVIDENCE_CONTENT_TYPES = Set.of(
            "image/jpeg",
            "image/png",
            "image/webp"
    );

    private static final Set<String> EXPENSE_SORT_FIELDS = Set.of(
            "id",
            "expenseDate",
            "createdAt",
            "amount"
    );

    private final ExpenseRepository expenseRepository;
    private final ExpenseEvidenceRepository evidenceRepository;
    private final UserRepository userRepository;
    private final MembershipRepository membershipRepository;

    private final StorageService storageService;
    private final AvatarUrlResolver avatarUrlResolver;
    private final AuditRecordService auditRecordService;
    private final NotificationService notificationService;
    private final FinanceAccessPolicy accessPolicy;

    private final EntityManager entityManager;

    // ===================== Khoản chi =====================

    @Transactional
    public ExpenseDetailResponse createExpense(
            Long managerId,
            CreateExpenseRequest request
    ) {
        User manager = accessPolicy.requireManager(managerId);

        User paidBy = userRepository.findById(request.paidById())
                .filter(accessPolicy::canBePayer)
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.EXPENSE_PAYER_INVALID
                ));

        Expense expense = new Expense();
        expense.setPaidBy(paidBy);
        expense.setCreatedBy(manager);
        expense.setName(request.name().trim());
        expense.setDescription(request.description().trim());
        expense.setAmount(request.amount());
        expense.setExpenseDate(request.expenseDate());

        expenseRepository.saveAndFlush(expense);
        entityManager.refresh(expense);

        auditRecordService.record(
                manager,
                AuditAction.EXPENSE_CREATED,
                AuditTargetType.EXPENSE,
                expense.getId(),
                snapshotOf(expense),
                null,
                Map.of(
                        "amount", expense.getAmount(),
                        "expenseDate", expense.getExpenseDate().toString(),
                        "paidById", paidBy.getId()
                )
        );

        log.info("[EXPENSE] Tạo khoản chi. expenseId={}, managerId={}, amount={}, paidById={}",
                expense.getId(), managerId, expense.getAmount(), paidBy.getId());

        notifyMembersOfNewExpense(manager, expense);

        return toDetailResponse(expense, List.of());
    }

    @Transactional(readOnly = true)
    public Page<ExpenseResponse> getExpenses(
            Long userId,
            ExpenseFilterRequest request
    ) {
        accessPolicy.requireViewer(userId);

        Pageable pageable = PaginationHelper.toPageable(
                request,
                EXPENSE_SORT_FIELDS
        );

        Specification<Expense> specification = ExpenseSpecification.filter(request);

        Page<Expense> page = expenseRepository.findAll(specification, pageable);

        Map<Long, Long> evidenceCounts = page.isEmpty()
                ? Map.of()
                : evidenceRepository
                .countByExpenseIds(
                        page.getContent().stream().map(Expense::getId).toList()
                )
                .stream()
                .collect(Collectors.toMap(
                        ExpenseEvidenceCount::getExpenseId,
                        ExpenseEvidenceCount::getTotal
                ));

        return page.map(expense -> new ExpenseResponse(
                expense.getId(),
                expense.getName(),
                expense.getAmount(),
                expense.getExpenseDate(),
                toUserSummary(expense.getPaidBy()),
                evidenceCounts.getOrDefault(expense.getId(), 0L),
                expense.getCreatedAt()
        ));
    }

    @Transactional(readOnly = true)
    public ExpenseDetailResponse getExpenseDetail(Long userId, Long expenseId) {
        accessPolicy.requireViewer(userId);

        Expense expense = expenseRepository.findWithDetailsById(expenseId)
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.EXPENSE_NOT_FOUND
                ));

        return toDetailResponse(expense, loadEvidences(expenseId));
    }

    @Transactional
    public ExpenseDetailResponse updateExpense(
            Long managerId,
            Long expenseId,
            UpdateExpenseRequest request
    ) {
        User manager = accessPolicy.requireManager(managerId);

        Expense expense = expenseRepository.findWithDetailsByIdForUpdate(expenseId)
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.EXPENSE_NOT_FOUND
                ));

        Map<String, Object> changes = new LinkedHashMap<>();

        if (request.name() != null) {
            String newName = request.name().trim();

            if (!newName.equals(expense.getName())) {
                changes.put("name", Map.of(
                        "before", expense.getName(),
                        "after", newName
                ));
                expense.setName(newName);
            }
        }

        if (request.description() != null) {
            String newDescription = request.description().trim();

            if (!newDescription.equals(expense.getDescription())) {
                // Không đưa nội dung dài vào audit, chỉ ghi nhận có thay đổi.
                changes.put("description", Map.of("changed", true));
                expense.setDescription(newDescription);
            }
        }

        if (request.amount() != null
                && !request.amount().equals(expense.getAmount())) {
            changes.put("amount", Map.of(
                    "before", expense.getAmount(),
                    "after", request.amount()
            ));
            expense.setAmount(request.amount());
        }

        if (request.expenseDate() != null
                && !request.expenseDate().equals(expense.getExpenseDate())) {
            changes.put("expenseDate", Map.of(
                    "before", expense.getExpenseDate().toString(),
                    "after", request.expenseDate().toString()
            ));
            expense.setExpenseDate(request.expenseDate());
        }

        if (request.paidById() != null
                && !request.paidById().equals(expense.getPaidBy().getId())) {
            User newPayer = userRepository.findById(request.paidById())
                    .filter(accessPolicy::canBePayer)
                    .orElseThrow(() -> new BusinessException(
                            BusinessErrorCode.EXPENSE_PAYER_INVALID
                    ));

            changes.put("paidById", Map.of(
                    "before", expense.getPaidBy().getId(),
                    "after", newPayer.getId()
            ));
            expense.setPaidBy(newPayer);
        }

        if (!changes.isEmpty()) {
            expenseRepository.saveAndFlush(expense);
            entityManager.refresh(expense);

            auditRecordService.record(
                    manager,
                    AuditAction.EXPENSE_UPDATED,
                    AuditTargetType.EXPENSE,
                    expense.getId(),
                    snapshotOf(expense),
                    null,
                    changes
            );

            log.info("[EXPENSE] Sửa khoản chi. expenseId={}, managerId={}, changedFields={}",
                    expense.getId(), managerId, changes.keySet());
        }

        return toDetailResponse(expense, loadEvidences(expenseId));
    }

    // ===================== Chứng từ =====================

    /** Bước 1: server sinh key, client dùng ticket để upload thẳng lên Cloudinary. */
    @Transactional(readOnly = true)
    public UploadTicket createEvidenceUploadTicket(
            Long managerId,
            Long expenseId,
            CreateEvidenceUploadTicketRequest request
    ) {
        accessPolicy.requireManager(managerId);

        if (!expenseRepository.existsById(expenseId)) {
            throw new BusinessException(BusinessErrorCode.EXPENSE_NOT_FOUND);
        }

        if (!EVIDENCE_CONTENT_TYPES.contains(request.contentType())) {
            throw new BusinessException(BusinessErrorCode.EXPENSE_EVIDENCE_INVALID_TYPE);
        }

        if (request.sizeBytes() > MAX_EVIDENCE_SIZE_BYTES) {
            throw new BusinessException(BusinessErrorCode.EXPENSE_EVIDENCE_TOO_LARGE);
        }

        if (evidenceRepository.countByExpense_Id(expenseId)
                >= MAX_EVIDENCES_PER_EXPENSE) {
            throw new BusinessException(
                    BusinessErrorCode.EXPENSE_EVIDENCE_LIMIT_EXCEEDED
            );
        }

        return storageService.createUploadTicket(new UploadRequest(
                StorageKeys.newExpenseEvidenceKey(expenseId),
                MediaKind.IMAGE,
                StorageVisibility.PRIVATE,
                request.contentType(),
                request.sizeBytes(),
                EVIDENCE_CONTENT_TYPES
        ));
    }

    /** Bước 2: xác nhận file đã upload, kiểm tra file thật rồi mới ghi DB. */
    @Transactional
    public ExpenseEvidenceResponse addEvidence(
            Long managerId,
            Long expenseId,
            AddExpenseEvidenceRequest request
    ) {
        User manager = accessPolicy.requireManager(managerId);

        // Khóa dòng khoản chi để hai lần xác nhận đồng thời không vượt giới hạn.
        Expense expense = expenseRepository.findWithDetailsByIdForUpdate(expenseId)
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.EXPENSE_NOT_FOUND
                ));

        String key = request.key().trim();

        if (!StorageKeys.isExpenseEvidenceKeyOf(expenseId, key)) {
            log.warn("[EXPENSE] Key chứng từ không hợp lệ. expenseId={}, managerId={}",
                    expenseId, managerId);
            throw new BusinessException(BusinessErrorCode.INVALID_FILE);
        }

        if (evidenceRepository.existsByStorageKey(key)) {
            throw new BusinessException(BusinessErrorCode.EXPENSE_EVIDENCE_ALREADY_ADDED);
        }

        // Hỏi Cloudinary về file thật, không tin lời khai của client.
        StoredObject stored = storageService
                .stat(key, MediaKind.IMAGE, StorageVisibility.PRIVATE)
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.FILE_NOT_UPLOADED
                ));

        if (evidenceRepository.countByExpense_Id(expenseId)
                >= MAX_EVIDENCES_PER_EXPENSE) {
            discardUploadedFile(key);
            throw new BusinessException(
                    BusinessErrorCode.EXPENSE_EVIDENCE_LIMIT_EXCEEDED
            );
        }

        if (stored.contentType() == null
                || !EVIDENCE_CONTENT_TYPES.contains(stored.contentType())) {
            log.warn("[EXPENSE] Chứng từ sai loại file. expenseId={}, contentType={}",
                    expenseId, stored.contentType());
            discardUploadedFile(key);
            throw new BusinessException(BusinessErrorCode.EXPENSE_EVIDENCE_INVALID_TYPE);
        }

        if (stored.sizeBytes() > MAX_EVIDENCE_SIZE_BYTES) {
            log.warn("[EXPENSE] Chứng từ quá dung lượng. expenseId={}, sizeBytes={}",
                    expenseId, stored.sizeBytes());
            discardUploadedFile(key);
            throw new BusinessException(BusinessErrorCode.EXPENSE_EVIDENCE_TOO_LARGE);
        }

        ExpenseEvidence evidence = new ExpenseEvidence();
        evidence.setExpense(expense);
        evidence.setUploadedBy(manager);
        evidence.setStorageKey(key);
        evidence.setContentType(stored.contentType());
        evidence.setSizeBytes(stored.sizeBytes());
        evidence.setWidth(stored.width());
        evidence.setHeight(stored.height());

        evidenceRepository.saveAndFlush(evidence);
        entityManager.refresh(evidence);

        auditRecordService.record(
                manager,
                AuditAction.EXPENSE_EVIDENCE_ADDED,
                AuditTargetType.EXPENSE,
                expense.getId(),
                snapshotOf(expense),
                null,
                Map.of(
                        "evidenceId", evidence.getId(),
                        "contentType", evidence.getContentType(),
                        "sizeBytes", evidence.getSizeBytes()
                )
        );

        log.info("[EXPENSE] Thêm chứng từ. expenseId={}, evidenceId={}, managerId={}, sizeBytes={}",
                expenseId, evidence.getId(), managerId, evidence.getSizeBytes());

        return toEvidenceResponse(evidence);
    }

    @Transactional
    public void removeEvidence(
            Long managerId,
            Long expenseId,
            Long evidenceId
    ) {
        User manager = accessPolicy.requireManager(managerId);

        Expense expense = expenseRepository.findWithDetailsByIdForUpdate(expenseId)
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.EXPENSE_NOT_FOUND
                ));

        ExpenseEvidence evidence = evidenceRepository
                .findByIdAndExpense_Id(evidenceId, expenseId)
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.EXPENSE_EVIDENCE_NOT_FOUND
                ));

        String key = evidence.getStorageKey();

        evidenceRepository.delete(evidence);

        auditRecordService.record(
                manager,
                AuditAction.EXPENSE_EVIDENCE_REMOVED,
                AuditTargetType.EXPENSE,
                expense.getId(),
                snapshotOf(expense),
                null,
                Map.of(
                        "evidenceId", evidenceId,
                        "storageKey", key
                )
        );

        // Chỉ xóa file thật sau khi DB commit, tránh mất file nếu transaction rollback.
        TransactionSynchronizationManager.registerSynchronization(
                new TransactionSynchronization() {
                    @Override
                    public void afterCommit() {
                        storageService.delete(
                                key,
                                MediaKind.IMAGE,
                                StorageVisibility.PRIVATE
                        );
                    }
                }
        );

        log.info("[EXPENSE] Gỡ chứng từ. expenseId={}, evidenceId={}, managerId={}",
                expenseId, evidenceId, managerId);
    }

    private void discardUploadedFile(String key) {
        storageService.delete(key, MediaKind.IMAGE, StorageVisibility.PRIVATE);
    }

    private List<ExpenseEvidence> loadEvidences(Long expenseId) {
        return evidenceRepository.findByExpense_IdOrderByCreatedAtAscIdAsc(expenseId);
    }


    private AuditTargetSnapshot snapshotOf(Expense expense) {
        // Tham số thứ 3 (status): khoản chi không có trạng thái nên để null.
        return new AuditTargetSnapshot(
                expense.getName(),
                expense.getPaidBy().getEmail(),
                null
        );
    }

    private void notifyMembersOfNewExpense(User manager, Expense expense) {
        // Mọi thành viên đang hoạt động, trừ người vừa tạo khoản chi
        List<User> members = membershipRepository
                .findAllWithUserByStatus(MembershipStatus.ACTIVE)
                .stream()
                .map(Membership::getUser)
                .filter(member -> !Objects.equals(member.getId(), manager.getId()))
                .toList();

        if (members.isEmpty()) {
            return;
        }

        String amount = NumberFormat
                .getIntegerInstance(Locale.forLanguageTag("vi-VN"))
                .format(expense.getAmount());

        notificationService.createNotifications(
                members,
                manager,
                NotificationType.EXPENSE_CREATED,
                "Khoản chi mới",
                manager.getDisplayName()
                        + " đã ghi nhận khoản chi \""
                        + abbreviate(expense.getName(), 60)
                        + "\" với số tiền "
                        + amount
                        + "đ.",
                NotificationResourceType.EXPENSE,
                expense.getId()
        );

        log.info("[EXPENSE] Gửi thông báo khoản chi mới. expenseId={}, recipients={}",
                expense.getId(), members.size());
    }

    private String abbreviate(String text, int maxLength) {
        return text.length() <= maxLength
                ? text
                : text.substring(0, maxLength - 1) + "…";
    }

    private ExpenseUserSummary toUserSummary(User user) {
        return new ExpenseUserSummary(
                user.getId(),
                user.getDisplayName(),
                avatarUrlResolver.resolve(user)
        );
    }

    private ExpenseEvidenceResponse toEvidenceResponse(ExpenseEvidence evidence) {
        return new ExpenseEvidenceResponse(
                evidence.getId(),
                storageService.signedUrl(
                        evidence.getStorageKey(),
                        MediaKind.IMAGE,
                        ImageVariant.ORIGINAL
                ),
                storageService.signedUrl(
                        evidence.getStorageKey(),
                        MediaKind.IMAGE,
                        ImageVariant.THUMBNAIL
                ),
                evidence.getContentType(),
                evidence.getSizeBytes(),
                evidence.getWidth(),
                evidence.getHeight(),
                evidence.getCreatedAt()
        );
    }

    private ExpenseDetailResponse toDetailResponse(
            Expense expense,
            List<ExpenseEvidence> evidences
    ) {
        return new ExpenseDetailResponse(
                expense.getId(),
                expense.getName(),
                expense.getDescription(),
                expense.getAmount(),
                expense.getExpenseDate(),
                toUserSummary(expense.getPaidBy()),
                toUserSummary(expense.getCreatedBy()),
                evidences.stream().map(this::toEvidenceResponse).toList(),
                expense.getCreatedAt(),
                expense.getUpdatedAt()
        );
    }
}
