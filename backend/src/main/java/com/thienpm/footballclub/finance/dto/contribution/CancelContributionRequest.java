package com.thienpm.footballclub.finance.dto.contribution;

import jakarta.validation.constraints.Size;

public record CancelContributionRequest(
        @Size(max = 500, message = "Lý do hủy không được vượt quá 500 ký tự.")
        String cancellationReason
) {}
