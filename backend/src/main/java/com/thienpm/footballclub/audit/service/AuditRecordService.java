package com.thienpm.footballclub.audit.service;

import com.thienpm.footballclub.audit.dto.*;
import com.thienpm.footballclub.audit.entity.AuditRecord;
import com.thienpm.footballclub.audit.enums.AuditAction;
import com.thienpm.footballclub.audit.enums.AuditTargetType;
import com.thienpm.footballclub.audit.repository.AuditRecordRepository;
import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.common.util.PaginationHelper;
import com.thienpm.footballclub.membership.entity.Membership;
import com.thienpm.footballclub.membership.entity.MembershipRequest;
import com.thienpm.footballclub.membership.repository.MembershipRepository;
import com.thienpm.footballclub.membership.repository.MembershipRequestRepository;
import com.thienpm.footballclub.user.entity.User;
import com.thienpm.footballclub.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AuditRecordService {

    private final AuditRecordRepository auditRecordRepository;
    private final UserRepository userRepository;
    private final MembershipRepository membershipRepository;
    private final MembershipRequestRepository membershipRequestRepository;

    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of(
            "id",
            "action",
            "occurredAt"
    );

    @Transactional
    public void record(
            User actor,
            AuditAction action,
            AuditTargetType targetType,
            Long targetId,
            String reason,
            Map<String, Object> changeSummary
    ) {
        AuditRecord auditRecord = new AuditRecord();

        auditRecord.setActor(actor);
        auditRecord.setAction(action);
        auditRecord.setTargetType(targetType);
        auditRecord.setTargetId(targetId);
        auditRecord.setReason(reason);
        auditRecord.setChangeSummary(changeSummary);

        auditRecordRepository.save(auditRecord);
    }

    @Transactional(readOnly = true)
    public Page<AuditRecordResponse> getAuditRecords(
            AuditRecordPaginationRequest request
    ) {
        Pageable pageable = PaginationHelper.toPageable(
                request,
                ALLOWED_SORT_FIELDS
        );

        String keyword = request.getKeyword();

        if (keyword != null) {
            keyword = keyword.trim();

            if (keyword.isEmpty()) {
                keyword = null;
            }
        }

        LocalDateTime fromDate = request.getFromDate() == null
                ? null
                : request.getFromDate().atStartOfDay();

        LocalDateTime toDateExclusive = request.getToDate() == null
                ? null
                : request.getToDate().plusDays(1).atStartOfDay();

        Page<AuditRecord> auditPage =
                auditRecordRepository.findAllWithFilters(
                        keyword,
                        request.getAction(),
                        request.getTargetType(),
                        request.getTargetId(),
                        AuditTargetType.USER,
                        AuditTargetType.MEMBERSHIP,
                        AuditTargetType.MEMBERSHIP_REQUEST,
                        fromDate,
                        toDateExclusive,
                        pageable
                );

        Set<Long> userTargetIds = auditPage.getContent().stream()
                .filter(record -> record.getTargetType() == AuditTargetType.USER)
                .map(AuditRecord::getTargetId)
                .collect(Collectors.toSet());

        Set<Long> membershipTargetIds = auditPage.getContent().stream()
                .filter(record -> record.getTargetType() == AuditTargetType.MEMBERSHIP)
                .map(AuditRecord::getTargetId)
                .collect(Collectors.toSet());

        Set<Long> membershipRequestTargetIds = auditPage.getContent().stream()
                .filter(record -> record.getTargetType() == AuditTargetType.MEMBERSHIP_REQUEST)
                .map(AuditRecord::getTargetId)
                .collect(Collectors.toSet());

        Map<Long, User> users = userTargetIds.isEmpty()
                ? Map.of()
                : userRepository.findAllById(userTargetIds)
                .stream()
                .collect(Collectors.toMap(
                        User::getId,
                        Function.identity()
                ));

        Map<Long, Membership> memberships = membershipTargetIds.isEmpty()
                ? Map.of()
                : membershipRepository.findAllWithUserByIdIn(membershipTargetIds)
                .stream()
                .collect(Collectors.toMap(
                        Membership::getId,
                        Function.identity()
                ));

        Map<Long, MembershipRequest> membershipRequests =
                membershipRequestTargetIds.isEmpty()
                        ? Map.of()
                        : membershipRequestRepository
                        .findAllWithUserByIdIn(membershipRequestTargetIds)
                        .stream()
                        .collect(Collectors.toMap(
                                MembershipRequest::getId,
                                Function.identity()
                        ));

        return auditPage.map(record ->
                toAuditRecordResponse(
                        record,
                        users,
                        memberships,
                        membershipRequests
                )
        );
    }

    @Transactional(readOnly = true)
    public AuditRecordDetailResponse getAuditRecordById(Long auditId) {
        AuditRecord record = auditRecordRepository.findWithActorById(auditId)
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.AUDIT_RECORD_NOT_FOUND
                ));

        AuditTargetResponse target = findTarget(record);

        return new AuditRecordDetailResponse(
                record.getId(),
                record.getAction(),
                record.getTargetType(),
                record.getTargetId(),
                toActorResponse(record.getActor()),
                target,
                record.getReason(),
                record.getChangeSummary(),
                record.getOccurredAt()
        );
    }

    private AuditTargetResponse findTarget(AuditRecord record) {
        return switch (record.getTargetType()) {
            case USER -> userRepository.findById(record.getTargetId())
                    .map(this::toUserTargetResponse)
                    .orElse(null);

            case MEMBERSHIP -> membershipRepository
                    .findWithUserById(record.getTargetId())
                    .map(this::toMembershipTargetResponse)
                    .orElse(null);

            case MEMBERSHIP_REQUEST -> membershipRequestRepository
                    .findWithDetailsById(record.getTargetId())
                    .map(this::toMembershipRequestTargetResponse)
                    .orElse(null);
        };
    }

    private AuditRecordResponse toAuditRecordResponse(
            AuditRecord record,
            Map<Long, User> users,
            Map<Long, Membership> memberships,
            Map<Long, MembershipRequest> membershipRequests
    ) {
        return new AuditRecordResponse(
                record.getId(),
                record.getAction(),
                record.getTargetType(),
                record.getTargetId(),
                toActorResponse(record.getActor()),
                toTargetResponse(
                        record,
                        users,
                        memberships,
                        membershipRequests
                ),
                record.getOccurredAt()
        );
    }

    private AuditTargetResponse toTargetResponse(
            AuditRecord record,
            Map<Long, User> users,
            Map<Long, Membership> memberships,
            Map<Long, MembershipRequest> membershipRequests
    ) {
        return switch (record.getTargetType()) {
            case USER -> {
                User user = users.get(record.getTargetId());
                yield user == null ? null : toUserTargetResponse(user);
            }

            case MEMBERSHIP -> {
                Membership membership = memberships.get(record.getTargetId());
                yield membership == null
                        ? null
                        : toMembershipTargetResponse(membership);
            }

            case MEMBERSHIP_REQUEST -> {
                MembershipRequest membershipRequest =
                        membershipRequests.get(record.getTargetId());

                yield membershipRequest == null
                        ? null
                        : toMembershipRequestTargetResponse(membershipRequest);
            }
        };
    }

    private AuditActorResponse toActorResponse(User user) {
        if (user == null) {
            return null;
        }

        return new AuditActorResponse(
                user.getId(),
                user.getDisplayName(),
                user.getEmail(),
                user.getAvatarUrl()
        );
    }

    private AuditTargetResponse toUserTargetResponse(User user) {
        return new AuditTargetResponse(
                user.getId(),
                user.getDisplayName(),
                user.getEmail(),
                user.getAccountStatus() == null
                        ? null
                        : user.getAccountStatus().name()
        );
    }

    private AuditTargetResponse toMembershipTargetResponse(
            Membership membership
    ) {
        User user = membership.getUser();

        return new AuditTargetResponse(
                membership.getId(),
                user.getDisplayName(),
                user.getEmail(),
                membership.getStatus().name()
        );
    }

    private AuditTargetResponse toMembershipRequestTargetResponse(
            MembershipRequest membershipRequest
    ) {
        User user = membershipRequest.getUser();

        return new AuditTargetResponse(
                membershipRequest.getId(),
                user.getDisplayName(),
                user.getEmail(),
                membershipRequest.getStatus().name()
        );
    }
}
