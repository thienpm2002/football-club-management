package com.thienpm.footballclub.finance.dto.expense;

import jakarta.validation.constraints.*;
import java.time.LocalDate;

public record CreateExpenseRequest(

        @NotBlank(message = "Vui lòng nhập tên khoản chi.")
        @Size(max = 150, message = "Tên khoản chi không được vượt quá 150 ký tự.")
        String name,

        @NotBlank(message = "Vui lòng nhập mô tả khoản chi.")
        String description,

        @NotNull(message = "Vui lòng nhập số tiền.")
        @Min(value = 1, message = "Số tiền phải lớn hơn 0.")
        Long amount,

        @NotNull(message = "Vui lòng chọn ngày chi.")
        @PastOrPresent(message = "Ngày chi không được ở tương lai.")
        LocalDate expenseDate,

        @NotNull(message = "Vui lòng chọn người chi.")
        @Positive(message = "ID người chi không hợp lệ.")
        Long paidById
) {}
