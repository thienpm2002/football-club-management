package com.thienpm.footballclub.finance.dto.contribution;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record CreateContributionRequest(

        @NotNull(message = "Vui lòng chọn đợt đóng quỹ")
        @Positive(message = "Đợt đóng quỹ không hợp lệ")
        Long campaignId,

        @NotNull(message = "Vui lòng nhập số tiền đóng góp")
        @Min(value = 10000, message = "Số tiền đóng góp tối thiểu là 10.000 VND")
        Long amount,

        @Size(max = 500, message = "Ghi chú không được vượt quá 500 ký tự")
        String note

) {
}
