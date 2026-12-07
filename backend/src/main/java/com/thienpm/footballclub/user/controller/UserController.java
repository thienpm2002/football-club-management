package com.thienpm.footballclub.user.controller;

import com.thienpm.footballclub.common.cookie.RefreshTokenCookieService;
import com.thienpm.footballclub.common.request.PaginationRequest;
import com.thienpm.footballclub.common.response.ApiResponse;
import com.thienpm.footballclub.common.response.PaginatedData;
import com.thienpm.footballclub.common.response.PaginationMetadata;
import com.thienpm.footballclub.storage.UploadTicket;
import com.thienpm.footballclub.user.dto.*;
import com.thienpm.footballclub.user.service.UserAvatarService;
import com.thienpm.footballclub.user.service.UserService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.Objects;

@RestController
@RequestMapping("/api/v1/users")
@Validated
@RequiredArgsConstructor
public class UserController {
    private final UserService userService;
    private final UserAvatarService userAvatarService;
    private final RefreshTokenCookieService refreshTokenCookieService;

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<UserResponse>> getMe(@AuthenticationPrincipal Jwt jwt) {
        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Lấy thông tin người dùng thành công.",
                        userService.getMe(userId)
                )
        );
    }

    @PatchMapping("/me")
    public ResponseEntity<ApiResponse<UserResponse>> updateProfile(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody UpdateProfileRequest request
    ) {
        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Cập nhật thông tin người dùng thành công.",
                        userService.updateProfile(userId, request)
                )
        );
    }

    @PatchMapping("/me/password")
    public ResponseEntity<ApiResponse<Void>> changePassword(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody ChangePasswordRequest request
    ) {
        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        userService.changePassword(userId, request);

        ResponseCookie expiredCookie = refreshTokenCookieService.clearRefreshCookie();

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, expiredCookie.toString())
                .body(ApiResponse.success(
                        "Thay đổi mật khẩu thành công.",
                        null
                ));
    }

    @PostMapping("/me/avatar/upload-ticket")
    public ApiResponse<UploadTicket> createAvatarTicket(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody AvatarTicketRequest request
    ) {
        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        UploadTicket ticket = userAvatarService.createAvatarTicket(
                userId,
                request.contentType(),
                request.size()
        );

        return ApiResponse.success("Tạo upload ticket thành công", ticket);
    }

    @PostMapping("/me/avatar/complete")
    public ApiResponse<AvatarResponse> completeAvatar(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody CompleteAvatarRequest request
    ) {
        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        AvatarResponse response = userAvatarService.completeAvatar(
                userId,
                request.key()
        );

        return ApiResponse.success("Cập nhật avatar thành công", response);
    }

    @DeleteMapping("/me/avatar")
    public ApiResponse<AvatarResponse> removeAvatar(
            @AuthenticationPrincipal Jwt jwt
    ) {
        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        AvatarResponse response = userAvatarService.removeAvatar(userId);

        return ApiResponse.success("Gỡ avatar thành công", response);
    }


    // ==================== Admin ====================

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<PaginatedData<UserSummaryResponse>>>
    getUsers(
            @Valid @ModelAttribute UserFilterRequest request
    ) {

        Page<UserSummaryResponse> userPage = userService.getUsers(request);

        PaginationMetadata pagination = new PaginationMetadata(
                userPage.getNumber(),
                userPage.getSize(),
                userPage.getTotalElements(),
                userPage.getTotalPages(),
                userPage.hasNext(),
                userPage.hasPrevious()
        );

        return ResponseEntity.ok(
                ApiResponse.successPage(
                        "Lấy danh sách người dùng thành công.",
                        userPage.getContent(),
                        pagination
                )
        );
    }

    @GetMapping("/{userId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<UserDetailResponse>> getDetailsUser(
            @PathVariable
            @Positive(message = "ID người dùng phải là số nguyên dương.")
            Long userId
    ) {
        UserDetailResponse response = userService.getDetailsUser(userId);

        return ResponseEntity.ok(
                ApiResponse.success("Lấy thông tin người dùng thành công.", response)
        );
    }

    @PatchMapping("/{userId}/role")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<UserDetailResponse>> updateRoleUser(
            @PathVariable
            @Positive(message = "ID người dùng phải là số nguyên dương.")
            Long userId,

            @Valid @RequestBody UpdateUserRoleRequest request,

            @AuthenticationPrincipal Jwt jwt
    ) {
        Long adminId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        UserDetailResponse response = userService.updateRoleUser(adminId, userId, request);

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Thay đổi role người dùng thành công.",
                        response
                )
        );
    }

    @PatchMapping("/{userId}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<UserDetailResponse>> updateUserStatus(
            @PathVariable
            @Positive(message = "ID người dùng phải là số nguyên dương.")
            Long userId,

            @Valid @RequestBody UpdateUserStatusRequest request,

            @AuthenticationPrincipal Jwt jwt
    ) {
        Long adminId = Long.valueOf(
                Objects.requireNonNull(jwt.getSubject())
        );

        UserDetailResponse response = userService.updateUserStatus(adminId, userId, request);

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Cập nhật trạng thái tài khoản thành công.",
                        response
                )
        );
    }
}
