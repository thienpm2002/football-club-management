package com.thienpm.footballclub.finance.dto.expense;

import java.time.LocalDateTime;

public record ExpenseEvidenceResponse(
        Long id,
        String url,
        String thumbnailUrl,
        String contentType,
        Long sizeBytes,
        Integer width,
        Integer height,
        LocalDateTime createdAt
) {}
