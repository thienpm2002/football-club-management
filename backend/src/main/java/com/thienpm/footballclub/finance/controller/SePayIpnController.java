package com.thienpm.footballclub.finance.controller;

import com.thienpm.footballclub.common.response.ApiResponse;
import com.thienpm.footballclub.finance.dto.payment.sepay.SePayIpnRequest;
import com.thienpm.footballclub.finance.service.sepay.SePayIpnService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/payments/webhooks")
@RequiredArgsConstructor
public class SePayIpnController {

    private final SePayIpnService sePayIpnService;

    @PostMapping("/sepay")
    public ResponseEntity<ApiResponse<Void>> receiveSePayIpn(
            @RequestHeader(
                    value = "X-Secret-Key",
                    required = false
            ) String secretKey,

            @Valid @RequestBody SePayIpnRequest request
    ) {
        sePayIpnService.handleIpn(secretKey, request);

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Tiếp nhận thông báo thanh toán thành công.",
                        null
                )
        );
    }
}
