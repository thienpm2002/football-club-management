package com.thienpm.footballclub.finance.service;

import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.membership.entity.Membership;
import com.thienpm.footballclub.membership.enums.MembershipStatus;
import com.thienpm.footballclub.membership.repository.MembershipRepository;
import com.thienpm.footballclub.user.entity.User;
import com.thienpm.footballclub.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/**
 * Nơi duy nhất quyết định "ai được làm gì" trong module tài chính.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class FinanceAccessPolicy {

    private static final String CLUB_MANAGER_ROLE = "CLUB_MANAGER";

    private final UserRepository userRepository;
    private final MembershipRepository membershipRepository;

    public User requireUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.USER_NOT_FOUND
                ));
    }

    public User requireManager(Long userId) {
        User user = requireUser(userId);

        if (!isClubManager(user)) {
            log.warn("[FINANCE] Từ chối: không phải quản lý. userId={}", userId);
            throw new BusinessException(BusinessErrorCode.FORBIDDEN);
        }

        return user;
    }

    /** Thành viên ACTIVE hoặc manager (quyền xem chung). */
    public User requireViewer(Long userId) {
        User user = requireUser(userId);

        if (!canView(user)) {
            log.warn("[FINANCE] Từ chối xem: không phải thành viên ACTIVE hoặc quản lý. userId={}",
                    userId);
            throw new BusinessException(BusinessErrorCode.FORBIDDEN);
        }

        return user;
    }

    /**
     * Chỉ thành viên ACTIVE. Manager không có membership vẫn bị từ chối
     * (dùng cho đóng góp và thanh toán của thành viên).
     */
    public User requireActiveMember(Long userId) {
        User user = requireUser(userId);

        if (!hasActiveMembership(userId)) {
            log.warn("[FINANCE] Từ chối: không phải thành viên ACTIVE. userId={}", userId);
            throw new BusinessException(BusinessErrorCode.FORBIDDEN);
        }

        return user;
    }

    /** Như requireActiveMember nhưng trả về Membership (cần joinedAt). */
    public Membership requireActiveMembership(Long userId) {
        return membershipRepository
                .findByUser_IdAndStatus(userId, MembershipStatus.ACTIVE)
                .orElseThrow(() -> {
                    log.warn("[FINANCE] Từ chối: không phải thành viên ACTIVE. userId={}", userId);
                    return new BusinessException(BusinessErrorCode.FORBIDDEN);
                });
    }

    /** Quyền xem tài chính: manager hoặc thành viên ACTIVE. */
    public boolean canView(User user) {
        return isClubManager(user) || hasActiveMembership(user.getId());
    }

    /**
     * Người chi tiền phải là thành viên ACTIVE của CLB.
     * Manager chưa có membership không được chọn (thực tế hầu hết manager đều là thành viên).
     */
    public boolean canBePayer(User user) {
        return hasActiveMembership(user.getId());
    }

    private boolean hasActiveMembership(Long userId) {
        return membershipRepository.existsByUser_IdAndStatus(
                userId,
                MembershipStatus.ACTIVE
        );
    }

    public boolean isClubManager(User user) {
        return user.getRole() != null
                && CLUB_MANAGER_ROLE.equals(user.getRole().getName());
    }
}