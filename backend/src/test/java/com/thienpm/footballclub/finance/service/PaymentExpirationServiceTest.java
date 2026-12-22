package com.thienpm.footballclub.finance.service;

import com.thienpm.footballclub.audit.enums.AuditAction;
import com.thienpm.footballclub.audit.enums.AuditTargetType;
import com.thienpm.footballclub.audit.service.AuditRecordService;
import com.thienpm.footballclub.finance.entity.Contribution;
import com.thienpm.footballclub.finance.entity.Payment;
import com.thienpm.footballclub.finance.enums.payment.PaymentMethod;
import com.thienpm.footballclub.finance.enums.payment.PaymentStatus;
import com.thienpm.footballclub.finance.repository.PaymentRepository;
import com.thienpm.footballclub.user.entity.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class PaymentExpirationServiceTest {

    private static final String REFERENCE = "PAY-ABC";

    @Mock
    private PaymentRepository paymentRepository;

    @Mock
    private AuditRecordService auditRecordService;

    @InjectMocks
    private PaymentExpirationService service;

    private Payment payment;

    @BeforeEach
    void setUp() {
        User contributor = mock(User.class);
        when(contributor.getEmail()).thenReturn("member@club.test");

        Contribution contribution = new Contribution();
        contribution.setId(20L);
        contribution.setContributor(contributor);

        payment = new Payment();
        payment.setId(10L);
        payment.setContribution(contribution);
        payment.setProvider("SEPAY");
        payment.setPaymentMethod(PaymentMethod.ONLINE_GATEWAY);
        payment.setStatus(PaymentStatus.PENDING);
        payment.setPaymentReference(REFERENCE);
        payment.setExpiresAt(LocalDateTime.now().minusMinutes(1));

        when(paymentRepository.findByPaymentReferenceForUpdate(REFERENCE))
                .thenReturn(Optional.of(payment));
    }

    @Test
    void expireIfPending_marksOverduePendingOnlinePaymentAsExpired() {
        service.expireIfPending(REFERENCE);

        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.EXPIRED);

        verify(auditRecordService).record(
                isNull(),
                eq(AuditAction.PAYMENT_EXPIRED),
                eq(AuditTargetType.PAYMENT),
                eq(10L),
                any(),
                isNull(),
                any()
        );
    }

    @Test
    void expireIfPending_doesNothing_whenNotYetDue() {
        payment.setExpiresAt(LocalDateTime.now().plusMinutes(5));

        service.expireIfPending(REFERENCE);

        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.PENDING);
        verifyNoInteractions(auditRecordService);
    }

    @Test
    void expireIfPending_doesNothing_whenExpiresAtIsMissing() {
        payment.setExpiresAt(null);

        service.expireIfPending(REFERENCE);

        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.PENDING);
        verifyNoInteractions(auditRecordService);
    }

    @Test
    void expireIfPending_neverTouchesPaymentThatIsAlreadyFinal() {
        for (PaymentStatus status : new PaymentStatus[]{
                PaymentStatus.SUCCEEDED,
                PaymentStatus.CANCELLED,
                PaymentStatus.EXPIRED,
                PaymentStatus.FAILED
        }) {
            payment.setStatus(status);

            service.expireIfPending(REFERENCE);

            assertThat(payment.getStatus()).isEqualTo(status);
        }

        verifyNoInteractions(auditRecordService);
    }

    @Test
    void expireIfPending_ignoresCashPayments() {
        payment.setPaymentMethod(PaymentMethod.CASH);

        service.expireIfPending(REFERENCE);

        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.PENDING);
        verifyNoInteractions(auditRecordService);
    }

    @Test
    void expireIfPending_ignoresPaymentsOfOtherProviders() {
        payment.setProvider("OTHER");

        service.expireIfPending(REFERENCE);

        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.PENDING);
        verifyNoInteractions(auditRecordService);
    }

    @Test
    void expireIfPending_returnsSilently_whenPaymentDoesNotExist() {
        when(paymentRepository.findByPaymentReferenceForUpdate("PAY-UNKNOWN"))
                .thenReturn(Optional.empty());

        service.expireIfPending("PAY-UNKNOWN");

        verifyNoInteractions(auditRecordService);
    }
}
