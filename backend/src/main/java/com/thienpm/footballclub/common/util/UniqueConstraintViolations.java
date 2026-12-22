package com.thienpm.footballclub.common.util;

import org.hibernate.exception.ConstraintViolationException;
import org.springframework.dao.DataIntegrityViolationException;

public final class UniqueConstraintViolations {

    private UniqueConstraintViolations() {
    }

    /**
     * Kiểm tra lỗi toàn vẹn dữ liệu có phải do vi phạm đúng ràng buộc có tên cho trước.
     * Duyệt cả chuỗi nguyên nhân, nhận diện theo tên ràng buộc của Hibernate
     * hoặc theo nội dung thông báo của driver.
     */
    public static boolean isViolationOf(
            DataIntegrityViolationException exception,
            String constraintName
    ) {
        Throwable cause = exception;

        while (cause != null) {
            if (cause instanceof ConstraintViolationException hibernate) {
                String name = hibernate.getConstraintName();

                if (name != null && name.endsWith(constraintName)) {
                    return true;
                }
            }

            String message = cause.getMessage();

            if (message != null && message.contains(constraintName)) {
                return true;
            }

            Throwable next = cause.getCause();
            cause = (next == cause) ? null : next;
        }

        return false;
    }
}
