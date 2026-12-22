package com.thienpm.footballclub.finance.dto.openingbalance;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateOpeningBalanceRequest(

        @NotNull(message = "Vui lòng nhập số tiền.")
        @Min(value = 1, message = "Số tiền phải lớn hơn 0.")
        Long amount,

        @Size(max = 500, message = "Ghi chú không được vượt quá 500 ký tự.")
        String note
) {
}
