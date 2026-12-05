package com.thienpm.footballclub.auth.exception;

import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;

public class RefreshTokenReuseException extends BusinessException {

    public RefreshTokenReuseException() {
        super(BusinessErrorCode.REFRESH_TOKEN_REUSE);
    }
}
