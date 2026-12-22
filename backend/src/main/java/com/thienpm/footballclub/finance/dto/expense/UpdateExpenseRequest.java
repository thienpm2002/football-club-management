package com.thienpm.footballclub.finance.dto.expense;

import jakarta.validation.constraints.*;
import java.time.LocalDate;

/** PATCH: trường nào null thì giữ nguyên (mọi cột đều bắt buộc nên không có nhu cầu xóa trống). */
public record UpdateExpenseRequest(

        @Pattern(regexp = ".*\\S.*", message = "Tên khoản chi không được để trống.")
        @Size(max = 150, message = "Tên khoản chi không được vượt quá 150 ký tự.")
        String name,

        @Pattern(regexp = "(?s).*\\S.*", message = "Mô tả không được để trống.")
        String description,

        @Min(value = 1, message = "Số tiền phải lớn hơn 0.")
        Long amount,

        @PastOrPresent(message = "Ngày chi không được ở tương lai.")
        LocalDate expenseDate,

        @Positive(message = "ID người chi không hợp lệ.")
        Long paidById
) {}
