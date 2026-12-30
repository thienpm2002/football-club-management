package com.thienpm.footballclub.support;

import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;
import org.assertj.core.api.ThrowableAssert.ThrowingCallable;

import java.lang.reflect.Method;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowable;

public final class BusinessAssertions {

    private BusinessAssertions() {
    }

    public static void assertBusinessError(
            ThrowingCallable callable,
            BusinessErrorCode expected
    ) {
        Throwable thrown = catchThrowable(callable);

        assertThat(thrown)
                .as("Mong đợi BusinessException với mã %s", expected)
                .isInstanceOf(BusinessException.class);

        assertThat(codeOf((BusinessException) thrown)).isEqualTo(expected);
    }

    public static void assertBusinessError(
            BusinessErrorCode expected,
            ThrowingCallable callable
    ) {
        assertBusinessError(callable, expected);
    }

    private static BusinessErrorCode codeOf(BusinessException exception) {
        for (Method method : exception.getClass().getMethods()) {
            if (method.getParameterCount() == 0
                    && method.getReturnType() == BusinessErrorCode.class) {
                try {
                    return (BusinessErrorCode) method.invoke(exception);
                } catch (ReflectiveOperationException e) {
                    throw new IllegalStateException(e);
                }
            }
        }

        throw new AssertionError(
                "BusinessException không có getter trả về BusinessErrorCode. "
                        + "Hãy chỉnh BusinessAssertions.codeOf cho khớp."
        );
    }
}
