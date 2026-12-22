package com.thienpm.footballclub.finance.dto.payment;

import com.thienpm.footballclub.finance.enums.payment.PaymentMethod;
import com.thienpm.footballclub.finance.enums.payment.PaymentStatus;

import java.time.LocalDateTime;

public record PaymentResponse(
        Long id,
        Long contributionId,
        Long amount,
        PaymentMethod paymentMethod,
        PaymentStatus status,
        String paymentReference,
        LocalDateTime createdAt
) {}
