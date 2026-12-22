package com.thienpm.footballclub.finance.repository;

public interface ExpiredPaymentCandidate {

    Long getId();

    String getPaymentReference();

    Long getAmount();
}
