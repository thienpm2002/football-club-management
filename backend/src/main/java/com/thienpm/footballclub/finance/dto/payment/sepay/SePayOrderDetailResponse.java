package com.thienpm.footballclub.finance.dto.payment.sepay;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record SePayOrderDetailResponse(
        Data data
) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Data(
            @JsonProperty("order_invoice_number")
            String orderInvoiceNumber,

            @JsonProperty("order_status")
            String orderStatus,

            @JsonProperty("order_amount")
            String orderAmount,

            @JsonProperty("order_currency")
            String orderCurrency,

            @JsonProperty("transactions")
            List<Transaction> transactions
    ) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Transaction(
            @JsonProperty("id")
            String transactionId,

            @JsonProperty("transaction_type")
            String transactionType,

            @JsonProperty("transaction_amount")
            String transactionAmount,

            @JsonProperty("transaction_currency")
            String transactionCurrency,

            @JsonProperty("transaction_status")
            String transactionStatus
    ) {}
}
