package com.thienpm.footballclub.finance.service.sepay;

import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.config.properties.SePayProperties;
import com.thienpm.footballclub.finance.dto.payment.sepay.SePayIpnOrder;
import com.thienpm.footballclub.finance.dto.payment.sepay.SePayIpnRequest;
import com.thienpm.footballclub.finance.dto.payment.sepay.SePayIpnTransaction;
import com.thienpm.footballclub.finance.service.PaymentConfirmationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.util.stream.Stream;

import static com.thienpm.footballclub.finance.testsupport.BusinessAssertions.assertBusinessError;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class SePayIpnServiceTest {

    private static final String SECRET = "ipn-secret";

    @Mock
    private SePayProperties sePayProperties;

    @Mock
    private PaymentConfirmationService paymentConfirmationService;

    @InjectMocks
    private SePayIpnService service;

    @BeforeEach
    void setUp() {
        when(sePayProperties.ipnSecretKey()).thenReturn(SECRET);
    }

    private static SePayIpnRequest request(String notificationType) {
        return new SePayIpnRequest(
                1_700_000_000L,
                notificationType,
                new SePayIpnOrder(
                        "order-1", "ORD-1", "CAPTURED", "VND",
                        "50000.00", "PAY-ABC"
                ),
                new SePayIpnTransaction(
                        "uuid-1", "BANK_TRANSFER", "TX-001", "PAYMENT",
                        "2026-12-19 13:26:50", "APPROVED", "50000", "VND", null
                )
        );
    }

    // ===== Xác thực secret =====

    @Test
    void handleIpn_paidNotification_delegatesToConfirmOnlineWithIpnSource() {
        service.handleIpn(SECRET, request("ORDER_PAID"));

        verify(paymentConfirmationService).confirmOnline(
                PaymentConfirmationService.Source.IPN,
                "PAY-ABC",
                "TX-001",
                "50000.00",
                "VND",
                "CAPTURED",
                "50000",
                "VND",
                "APPROVED",
                "PAYMENT"
        );
    }

    @Test
    void handleIpn_wrongSecret_isRejectedAndNothingIsProcessed() {
        assertBusinessError(
                () -> service.handleIpn("wrong", request("ORDER_PAID")),
                BusinessErrorCode.PAYMENT_IPN_UNAUTHORIZED
        );

        verifyNoInteractions(paymentConfirmationService);
    }

    @Test
    void handleIpn_missingSecret_isRejected() {
        assertBusinessError(
                () -> service.handleIpn(null, request("ORDER_PAID")),
                BusinessErrorCode.PAYMENT_IPN_UNAUTHORIZED
        );
        assertBusinessError(
                () -> service.handleIpn("  ", request("ORDER_PAID")),
                BusinessErrorCode.PAYMENT_IPN_UNAUTHORIZED
        );

        verifyNoInteractions(paymentConfirmationService);
    }

    @Test
    void handleIpn_rejectsEverything_whenServerSecretIsNotConfigured() {
        when(sePayProperties.ipnSecretKey()).thenReturn("");

        assertBusinessError(
                () -> service.handleIpn("", request("ORDER_PAID")),
                BusinessErrorCode.PAYMENT_IPN_UNAUTHORIZED
        );

        verifyNoInteractions(paymentConfirmationService);
    }

    // ===== Cấu trúc và loại thông báo =====

    static Stream<Arguments> invalidRequests() {
        SePayIpnRequest valid = request("ORDER_PAID");

        return Stream.of(
                Arguments.of((SePayIpnRequest) null),
                Arguments.of(new SePayIpnRequest(
                        null, "ORDER_PAID", valid.order(), valid.transaction())),
                Arguments.of(new SePayIpnRequest(
                        1L, " ", valid.order(), valid.transaction())),
                Arguments.of(new SePayIpnRequest(
                        1L, "ORDER_PAID", null, valid.transaction())),
                Arguments.of(new SePayIpnRequest(
                        1L, "ORDER_PAID", valid.order(), null))
        );
    }

    @ParameterizedTest
    @MethodSource("invalidRequests")
    void handleIpn_malformedRequest_isRejected(SePayIpnRequest request) {
        assertBusinessError(
                () -> service.handleIpn(SECRET, request),
                BusinessErrorCode.PAYMENT_IPN_INVALID
        );

        verifyNoInteractions(paymentConfirmationService);
    }

    @Test
    void handleIpn_nonPaidNotification_isAcknowledgedWithoutProcessing() {
        service.handleIpn(SECRET, request("TRANSACTION_VOID"));

        verifyNoInteractions(paymentConfirmationService);
    }
}
