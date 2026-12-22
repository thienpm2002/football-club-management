package com.thienpm.footballclub.finance.dto.payment;

import com.thienpm.footballclub.finance.enums.payment.PaymentMethod;
import jakarta.validation.constraints.NotNull;

public record CreatePaymentRequest(

        @NotNull(message = "Phương thức thanh toán không được để trống.")
        PaymentMethod paymentMethod

) {}
