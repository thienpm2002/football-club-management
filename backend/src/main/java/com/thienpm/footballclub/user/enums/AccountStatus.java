package com.thienpm.footballclub.user.enums;

import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;

public enum AccountStatus {
    ACTIVE, LOCKED, DISABLED, ANONYMIZED;

    public boolean canTransitionTo(AccountStatus target) {
        return switch (this) {
            case ACTIVE, LOCKED -> target != this;          // ACTIVE <-> LOCKED, và -> DISABLED, ANONYMIZED
            case DISABLED       -> target == ANONYMIZED;
            case ANONYMIZED     -> false;
        };
    }

    public static AccountStatus fromValue(String value) {
        if (value == null || value.isBlank()) {
            throw new BusinessException(BusinessErrorCode.INVALID_ACCOUNT_STATUS);
        }

        try {
            return AccountStatus.valueOf(value.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new BusinessException(BusinessErrorCode.INVALID_ACCOUNT_STATUS);
        }
    }
}
