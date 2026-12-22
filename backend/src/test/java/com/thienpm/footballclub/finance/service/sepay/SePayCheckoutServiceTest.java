package com.thienpm.footballclub.finance.service.sepay;

import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.config.properties.SePayProperties;
import com.thienpm.footballclub.finance.dto.payment.SePayCheckoutData;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import static com.thienpm.footballclub.finance.testsupport.BusinessAssertions.assertBusinessError;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class SePayCheckoutServiceTest {

    /** Tính độc lập bằng Python theo đúng đặc tả ký của SePay. */
    private static final String EXPECTED_SIGNATURE =
            "4l+clQl7VEvfrWz9njOlgW3GcUgPQPscScNyMouVxY4=";

    @Mock
    private SePayProperties properties;

    @InjectMocks
    private SePayCheckoutService service;

    @BeforeEach
    void setUp() {
        when(properties.merchantId()).thenReturn("SP-TEST-001");
        when(properties.secretKey()).thenReturn("spsk_test_secret");
        when(properties.checkoutUrl())
                .thenReturn("https://pay.sepay.test/v1/checkout/init");
        when(properties.successUrl())
                .thenReturn("https://club.test/finance/payments/success");
        when(properties.errorUrl())
                .thenReturn("https://club.test/finance/payments/error");
        when(properties.cancelUrl())
                .thenReturn("https://club.test/finance/payments/cancel");
    }

    private SePayCheckoutData create() {
        return service.createCheckoutData(
                50_000L, 100L, "PAY-ABC", "Dong gop CLB"
        );
    }

    // ===== nội dung form =====

    @Test
    void createCheckoutData_buildsFormFieldsInSePayOrder() {
        SePayCheckoutData data = create();

        assertThat(data.checkoutUrl())
                .isEqualTo("https://pay.sepay.test/v1/checkout/init");

        assertThat(data.formFields()).containsExactly(
                java.util.Map.entry("order_amount", "50000"),
                java.util.Map.entry("merchant", "SP-TEST-001"),
                java.util.Map.entry("currency", "VND"),
                java.util.Map.entry("operation", "PURCHASE"),
                java.util.Map.entry("order_description", "Dong gop CLB"),
                java.util.Map.entry("order_invoice_number", "PAY-ABC"),
                java.util.Map.entry("payment_method", "BANK_TRANSFER"),
                java.util.Map.entry("success_url",
                        "https://club.test/finance/payments/success?paymentId=100"),
                java.util.Map.entry("error_url",
                        "https://club.test/finance/payments/error?paymentId=100"),
                java.util.Map.entry("cancel_url",
                        "https://club.test/finance/payments/cancel?paymentId=100"),
                java.util.Map.entry("lang", "vi"),
                java.util.Map.entry("signature", EXPECTED_SIGNATURE)
        );
    }

    @Test
    void createCheckoutData_formFieldsAreReadOnly() {
        SePayCheckoutData data = create();

        assertThatThrownBy(() -> data.formFields().put("order_amount", "1"))
                .isInstanceOf(UnsupportedOperationException.class);
    }

    // ===== chữ ký =====

    @Test
    void signature_matchesKnownAnswer() {
        assertThat(create().formFields().get("signature"))
                .isEqualTo(EXPECTED_SIGNATURE);
    }

    @Test
    void signature_changesWhenAmountIsTamperedWith() {
        String original = create().formFields().get("signature");

        String tampered = service.createCheckoutData(
                60_000L, 100L, "PAY-ABC", "Dong gop CLB"
        ).formFields().get("signature");

        assertThat(tampered).isNotEqualTo(original);
    }

    @Test
    void signature_changesWithSecretKey() {
        String original = create().formFields().get("signature");
        when(properties.secretKey()).thenReturn("another_secret");

        assertThat(create().formFields().get("signature"))
                .isNotEqualTo(original);
    }

    @Test
    void signature_doesNotCoverLangField() {
        // lang không nằm trong danh sách trường được ký: chữ ký chỉ phụ thuộc 10 trường còn lại.
        assertThat(create().formFields()).containsKey("lang");
        assertThat(create().formFields().get("signature"))
                .isEqualTo(EXPECTED_SIGNATURE);
    }

    // ===== đầu vào không hợp lệ =====

    @ParameterizedTest(name = "amount={0}, reference={1}, description={2}")
    @CsvSource(nullValues = "null", value = {
            "null,  PAY-1, Dong gop",
            "0,     PAY-1, Dong gop",
            "-1,    PAY-1, Dong gop",
            "50000, null,  Dong gop",
            "50000, '',    Dong gop",
            "50000, '  ',  Dong gop",
            "50000, PAY-1, null",
            "50000, PAY-1, ''"
    })
    void createCheckoutData_invalidInput_isRejected(
            Long amount,
            String reference,
            String description
    ) {
        assertBusinessError(
                () -> service.createCheckoutData(amount, 100L, reference, description),
                BusinessErrorCode.PAYMENT_CHECKOUT_INVALID_INPUT
        );
    }

    // ===== cấu hình thiếu =====

    @Test
    void createCheckoutData_failsFast_whenMerchantIdIsMissing() {
        when(properties.merchantId()).thenReturn(" ");

        assertThatThrownBy(this::create)
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    void createCheckoutData_failsFast_whenSecretKeyIsMissing() {
        when(properties.secretKey()).thenReturn(null);

        assertThatThrownBy(this::create)
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    void createCheckoutData_failsFast_whenCheckoutUrlIsMissing() {
        when(properties.checkoutUrl()).thenReturn("");

        assertThatThrownBy(this::create)
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    void createCheckoutData_failsFast_whenReturnUrlIsNotConfigured() {
        when(properties.successUrl()).thenReturn("");

        assertThatThrownBy(this::create)
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    void createCheckoutData_failsFast_whenPaymentIdIsMissing() {
        assertThatThrownBy(() -> service.createCheckoutData(
                50_000L, null, "PAY-ABC", "Dong gop CLB"
        )).isInstanceOf(IllegalStateException.class);
    }
}
