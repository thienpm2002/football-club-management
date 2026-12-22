package com.thienpm.footballclub.audit.service;

import com.thienpm.footballclub.audit.dto.AuditRecordDetailResponse;
import com.thienpm.footballclub.audit.dto.AuditRecordPaginationRequest;
import com.thienpm.footballclub.audit.dto.AuditRecordResponse;
import com.thienpm.footballclub.audit.dto.AuditTargetSnapshot;
import com.thienpm.footballclub.audit.entity.AuditRecord;
import com.thienpm.footballclub.audit.enums.AuditAction;
import com.thienpm.footballclub.audit.enums.AuditTargetType;
import com.thienpm.footballclub.audit.repository.AuditRecordRepository;
import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.user.entity.User;
import com.thienpm.footballclub.user.enums.AccountStatus;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuditRecordServiceTest {

    @Mock
    private AuditRecordRepository auditRecordRepository;

    @InjectMocks
    private AuditRecordService auditRecordService;

    // --------------------------------------------------
    // RECORD
    // --------------------------------------------------

    @Test
    void record_shouldSaveAuditRecordWithSnapshot() {
        User actor = createUser(1L);

        AuditTargetSnapshot snapshot = new AuditTargetSnapshot(
                "Quỹ tháng 12",
                "member@gmail.com",
                "PENDING"
        );

        Map<String, Object> changes = Map.of(
                "amount", 100_000L,
                "status", "PENDING"
        );

        when(auditRecordRepository.save(any(AuditRecord.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        auditRecordService.record(
                actor,
                AuditAction.CONTRIBUTION_CREATED,
                AuditTargetType.CONTRIBUTION,
                10L,
                snapshot,
                null,
                changes
        );

        ArgumentCaptor<AuditRecord> captor =
                ArgumentCaptor.forClass(AuditRecord.class);

        verify(auditRecordRepository).save(captor.capture());

        AuditRecord saved = captor.getValue();

        assertEquals(actor, saved.getActor());
        assertEquals(AuditAction.CONTRIBUTION_CREATED, saved.getAction());
        assertEquals(AuditTargetType.CONTRIBUTION, saved.getTargetType());
        assertEquals(10L, saved.getTargetId());

        assertEquals("Quỹ tháng 12", saved.getTargetDisplayName());
        assertEquals("member@gmail.com", saved.getTargetEmail());
        assertEquals("PENDING", saved.getTargetStatus());

        assertNull(saved.getReason());
        assertEquals(changes, saved.getChangeSummary());
    }

    @Test
    void record_shouldSaveAuditRecordWithoutSnapshot() {
        User actor = createUser(1L);

        when(auditRecordRepository.save(any(AuditRecord.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        auditRecordService.record(
                actor,
                AuditAction.USER_ROLE_CHANGED,
                AuditTargetType.USER,
                2L,
                null,
                "Thay đổi vai trò",
                Map.of(
                        "oldRole", "MEMBER",
                        "newRole", "CLUB_MANAGER"
                )
        );

        ArgumentCaptor<AuditRecord> captor =
                ArgumentCaptor.forClass(AuditRecord.class);

        verify(auditRecordRepository).save(captor.capture());

        AuditRecord saved = captor.getValue();

        assertEquals(2L, saved.getTargetId());
        assertNull(saved.getTargetDisplayName());
        assertNull(saved.getTargetEmail());
        assertNull(saved.getTargetStatus());
        assertEquals("Thay đổi vai trò", saved.getReason());
    }

    // --------------------------------------------------
    // GET LIST
    // --------------------------------------------------

    @Test
    void getAuditRecords_shouldReturnMappedPage() {
        User actor = createUser(1L);
        AuditRecord record = createAuditRecord(actor);

        AuditRecordPaginationRequest request =
                new AuditRecordPaginationRequest();

        Page<AuditRecord> auditPage = new PageImpl<>(
                List.of(record),
                PageRequest.of(
                        0,
                        10,
                        Sort.by(Sort.Direction.DESC, "occurredAt")
                ),
                1
        );

        when(auditRecordRepository.findAllWithFilters(
                isNull(),
                isNull(),
                isNull(),
                isNull(),
                isNull(),
                isNull(),
                any()
        )).thenReturn(auditPage);

        Page<AuditRecordResponse> result =
                auditRecordService.getAuditRecords(request);

        assertEquals(1, result.getTotalElements());

        AuditRecordResponse response = result.getContent().getFirst();

        assertEquals(record.getId(), response.id());
        assertEquals(record.getAction(), response.action());
        assertEquals(record.getTargetType(), response.targetType());
        assertEquals(record.getTargetId(), response.targetId());

        assertNotNull(response.actor());
        assertEquals(actor.getId(), response.actor().id());

        assertNotNull(response.target());
        assertEquals("Quỹ tháng 12", response.target().displayName());
        assertEquals("member@gmail.com", response.target().email());
        assertEquals("PENDING", response.target().status());
    }

    @Test
    void getAuditRecords_shouldTrimKeywordAndApplyDateRange() {
        AuditRecordPaginationRequest request =
                new AuditRecordPaginationRequest();

        request.setKeyword("  quỹ tháng 12  ");
        request.setFromDate(LocalDate.of(2026, 12, 1));
        request.setToDate(LocalDate.of(2026, 12, 31));

        when(auditRecordRepository.findAllWithFilters(
                eq("quỹ tháng 12"),
                isNull(),
                isNull(),
                isNull(),
                eq(LocalDate.of(2026, 12, 1).atStartOfDay()),
                eq(LocalDate.of(2027, 1, 1).atStartOfDay()),
                any()
        )).thenReturn(Page.empty());

        auditRecordService.getAuditRecords(request);

        verify(auditRecordRepository).findAllWithFilters(
                eq("quỹ tháng 12"),
                isNull(),
                isNull(),
                isNull(),
                eq(LocalDate.of(2026, 12, 1).atStartOfDay()),
                eq(LocalDate.of(2027, 1, 1).atStartOfDay()),
                any()
        );
    }

    @Test
    void getAuditRecords_shouldConvertBlankKeywordToNull() {
        AuditRecordPaginationRequest request =
                new AuditRecordPaginationRequest();

        request.setKeyword("   ");

        when(auditRecordRepository.findAllWithFilters(
                isNull(),
                isNull(),
                isNull(),
                isNull(),
                isNull(),
                isNull(),
                any()
        )).thenReturn(Page.empty());

        auditRecordService.getAuditRecords(request);

        verify(auditRecordRepository).findAllWithFilters(
                isNull(),
                isNull(),
                isNull(),
                isNull(),
                isNull(),
                isNull(),
                any()
        );
    }

    // --------------------------------------------------
    // GET DETAIL
    // --------------------------------------------------

    @Test
    void getAuditRecordById_shouldReturnDetailWithSnapshot() {
        User actor = createUser(1L);
        AuditRecord record = createAuditRecord(actor);

        when(auditRecordRepository.findWithActorById(10L))
                .thenReturn(Optional.of(record));

        AuditRecordDetailResponse response =
                auditRecordService.getAuditRecordById(10L);

        assertEquals(record.getId(), response.id());
        assertEquals(record.getAction(), response.action());
        assertEquals(record.getTargetType(), response.targetType());
        assertEquals(record.getTargetId(), response.targetId());

        assertNotNull(response.actor());
        assertEquals(actor.getId(), response.actor().id());

        assertNotNull(response.target());
        assertEquals("Quỹ tháng 12", response.target().displayName());
        assertEquals("member@gmail.com", response.target().email());
        assertEquals("PENDING", response.target().status());

        assertEquals("Ghi nhận khoản đóng góp", response.reason());
        assertEquals(
                Map.of("amount", 100_000L),
                response.changeSummary()
        );
    }

    @Test
    void getAuditRecordById_shouldReturnNullSnapshotFieldsWhenAbsent() {
        User actor = createUser(1L);

        AuditRecord record = createAuditRecord(actor);
        record.setTargetDisplayName(null);
        record.setTargetEmail(null);
        record.setTargetStatus(null);

        when(auditRecordRepository.findWithActorById(10L))
                .thenReturn(Optional.of(record));

        AuditRecordDetailResponse response =
                auditRecordService.getAuditRecordById(10L);

        assertNotNull(response.target());
        assertEquals(10L, response.target().id());
        assertNull(response.target().displayName());
        assertNull(response.target().email());
        assertNull(response.target().status());
    }

    @Test
    void getAuditRecordById_shouldThrowWhenNotFound() {
        when(auditRecordRepository.findWithActorById(999L))
                .thenReturn(Optional.empty());

        BusinessException exception = assertThrows(
                BusinessException.class,
                () -> auditRecordService.getAuditRecordById(999L)
        );

        assertEquals(
                BusinessErrorCode.AUDIT_RECORD_NOT_FOUND,
                exception.getErrorCode()
        );
    }

    // --------------------------------------------------
    // TEST DATA
    // --------------------------------------------------

    private User createUser(Long id) {
        User user = new User();
        user.setId(id);
        user.setDisplayName("Admin");
        user.setEmail("admin@gmail.com");
        user.setAvatarUrl("https://example.com/avatar.png");
        user.setAccountStatus(AccountStatus.ACTIVE);
        return user;
    }

    private AuditRecord createAuditRecord(User actor) {
        AuditRecord record = new AuditRecord();

        record.setId(10L);
        record.setActor(actor);
        record.setAction(AuditAction.CONTRIBUTION_CREATED);
        record.setTargetType(AuditTargetType.CONTRIBUTION);
        record.setTargetId(10L);

        record.setTargetDisplayName("Quỹ tháng 12");
        record.setTargetEmail("member@gmail.com");
        record.setTargetStatus("PENDING");

        record.setReason("Ghi nhận khoản đóng góp");
        record.setChangeSummary(Map.of("amount", 100_000L));
        record.setOccurredAt(LocalDateTime.of(2026, 12, 16, 8, 0));

        return record;
    }
}
