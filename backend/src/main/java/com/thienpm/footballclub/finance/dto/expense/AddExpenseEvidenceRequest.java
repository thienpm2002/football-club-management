package com.thienpm.footballclub.finance.dto.expense;

import jakarta.validation.constraints.NotBlank;

public record AddExpenseEvidenceRequest(

        @NotBlank(message = "Thiếu khóa file đã upload.")
        String key
) {}
