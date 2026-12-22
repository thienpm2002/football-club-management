package com.thienpm.footballclub.finance.controller;

import com.thienpm.footballclub.common.request.PaginationRequest;
import com.thienpm.footballclub.common.response.ApiResponse;
import com.thienpm.footballclub.common.response.PaginatedData;
import com.thienpm.footballclub.common.response.PaginationMetadata;
import com.thienpm.footballclub.finance.dto.payment.CreatePaymentRequest;
import com.thienpm.footballclub.finance.dto.payment.CreatePaymentResponse;
import com.thienpm.footballclub.finance.dto.payment.PaymentDetailResponse;
import com.thienpm.footballclub.finance.dto.payment.PaymentResponse;
import com.thienpm.footballclub.finance.service.PaymentConfirmationService;
import com.thienpm.footballclub.finance.service.PaymentService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.Objects;

@RestController
@RequestMapping("/api/v1")
@Validated
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;
    private final PaymentConfirmationService paymentConfirmationService;

    @PostMapping("/contributions/{contributionId}/payment-attempts")
    public ResponseEntity<ApiResponse<CreatePaymentResponse>> createPayment(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID khoản đóng góp phải là số nguyên dương.")
            Long contributionId,

            @Valid @RequestBody CreatePaymentRequest request
    ) {

        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success(
                        "Tạo yêu cầu thanh toán thành công.",
                        paymentService.createPayment(
                                userId,
                                contributionId,
                                request
                        )
                ));
    }


    @PostMapping("/payments/{paymentId}/retry")
    public ResponseEntity<ApiResponse<CreatePaymentResponse>> retryPayment(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID giao dịch phải là số nguyên dương.")
            Long paymentId
    ) {
        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Xử lý yêu cầu thanh toán lại thành công.",
                        paymentService.retryOnlinePayment(userId, paymentId)
                )
        );
    }

    @GetMapping("/contributions/{contributionId}/payment-attempts")
    public ResponseEntity<ApiResponse<PaginatedData<PaymentResponse>>> getPayments(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID khoản đóng góp phải là số nguyên dương.")
            Long contributionId,

            @Valid @ModelAttribute PaginationRequest request
    ) {
        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        Page<PaymentResponse> paymentPage = paymentService.getPayments(userId, contributionId, request);

        PaginationMetadata pagination = new PaginationMetadata(
                paymentPage.getNumber(),
                paymentPage.getSize(),
                paymentPage.getTotalElements(),
                paymentPage.getTotalPages(),
                paymentPage.hasNext(),
                paymentPage.hasPrevious()
        );

        return ResponseEntity.ok(
                ApiResponse.successPage(
                        "Lấy danh sách giao dịch thành công.",
                        paymentPage.getContent(),
                        pagination
                )
        );
    }

    @GetMapping("/payments/{paymentId}")
    public ResponseEntity<ApiResponse<PaymentDetailResponse>> getPaymentDetail(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID giao dịch phải là số nguyên dương.")
            Long paymentId
    ) {
        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Lấy giao dịch thành công.",
                       paymentService.getPaymentDetail(userId, paymentId)
                )
        );
    }

    // Kết hợp với tạo payment để phục vụ đổi phương thức thanh toán
    @PostMapping("/payments/{paymentId}/cancel")
    public ResponseEntity<ApiResponse<Void>> cancelPayment(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID giao dịch phải là số nguyên dương.")
            Long paymentId
    ) {
        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        paymentService.cancelPayment(userId, paymentId);

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Hủy giao dịch thanh toán thành công.",
                        null)
        );
    }

    @PostMapping("/payments/{paymentId}/confirm-cash")
    public ResponseEntity<ApiResponse<Void>> confirmCash(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID giao dịch phải là số nguyên dương.")
            Long paymentId
    ) {
        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        paymentConfirmationService.confirmCash(userId, paymentId);

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Xác nhận thanh toán tiền mặt thành công.",
                        null)
        );
    }
}

