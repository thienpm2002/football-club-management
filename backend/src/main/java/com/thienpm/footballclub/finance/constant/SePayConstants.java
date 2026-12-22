package com.thienpm.footballclub.finance.constant;

public final class SePayConstants {

    private SePayConstants() {
    }

    /** Giá trị lưu ở cột payments.provider. */
    public static final String PROVIDER = "SEPAY";

    public static final String CURRENCY_VND = "VND";

    // Trạng thái đơn hàng (order_status)
    public static final String ORDER_STATUS_CAPTURED = "CAPTURED";
    public static final String ORDER_STATUS_CANCELLED = "CANCELLED";
    public static final String ORDER_STATUS_WAITING = "AUTHENTICATION_NOT_NEEDED";

    // Giao dịch
    public static final String TRANSACTION_STATUS_APPROVED = "APPROVED";
    public static final String TRANSACTION_TYPE_PAYMENT = "PAYMENT";

    // Loại thông báo IPN
    public static final String NOTIFICATION_ORDER_PAID = "ORDER_PAID";
}
