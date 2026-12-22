package com.thienpm.footballclub.finance.dto.payment;

public record CreatePaymentResponse(
        PaymentResponse payment,
        SePayCheckoutData checkoutData
) {
}
