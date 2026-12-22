package com.thienpm.footballclub.finance.dto.payment.sepay;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonIgnoreProperties(ignoreUnknown = true)
public record SePayIpnRequest(
        Long timestamp,

        @JsonProperty("notification_type")
        String notificationType,

        SePayIpnOrder order,

        SePayIpnTransaction transaction
) {
}
