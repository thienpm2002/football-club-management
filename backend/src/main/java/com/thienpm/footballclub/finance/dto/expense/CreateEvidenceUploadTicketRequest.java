package com.thienpm.footballclub.finance.dto.expense;

import jakarta.validation.constraints.*;

public record CreateEvidenceUploadTicketRequest(

        @NotBlank(message = "Vui lòng cung cấp loại file.")
        String contentType,

        @NotNull(message = "Vui lòng cung cấp dung lượng file.")
        @Positive(message = "Dung lượng file không hợp lệ.")
        Long sizeBytes
) {}
