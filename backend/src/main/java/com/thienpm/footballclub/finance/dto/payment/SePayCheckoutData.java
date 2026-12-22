package com.thienpm.footballclub.finance.dto.payment;

import java.util.Map;

public record SePayCheckoutData(
        String checkoutUrl,
        Map<String, String> formFields
) {
}
