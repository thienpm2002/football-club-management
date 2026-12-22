package com.thienpm.footballclub.finance.repository;

import com.thienpm.footballclub.finance.enums.contribution.ContributionType;

public interface ConfirmedContributionTotal {
    ContributionType getContributionType();
    Long getTotalAmount();
    Long getTotalCount();
}
