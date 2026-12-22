package com.thienpm.footballclub.finance.service.sepay;

import com.thienpm.footballclub.config.properties.SePayProperties;
import com.thienpm.footballclub.finance.dto.payment.sepay.SePayOrderDetailResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import java.time.Duration;
import java.util.Map;
import java.util.Optional;

@Slf4j
@Component
public class SePayOrderApiClient {

    private final RestClient restClient;

    public SePayOrderApiClient(
            SePayProperties properties,
            RestClient.Builder restClientBuilder
    ) {
        if (!StringUtils.hasText(properties.apiBaseUrl())
                || !StringUtils.hasText(properties.merchantId())
                || !StringUtils.hasText(properties.secretKey())) {
            throw new IllegalStateException("Thiếu cấu hình SePay API.");
        }

        SimpleClientHttpRequestFactory requestFactory =
                new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofSeconds(5));
        requestFactory.setReadTimeout(Duration.ofSeconds(10));

        this.restClient = restClientBuilder
                .baseUrl(properties.apiBaseUrl())
                .requestFactory(requestFactory)
                .defaultHeaders(headers ->
                        headers.setBasicAuth(
                                properties.merchantId(),
                                properties.secretKey()
                        )
                )
                .build();
    }

    /**
     * Tra cứu order theo paymentReference.
     * Chỉ HTTP 404 được hiểu là không tìm thấy order.
     * Các lỗi HTTP khác và lỗi kết nối vẫn được ném ra để caller xử lý.
     */
    public Optional<SePayOrderDetailResponse.Data> findOrderDetail(
            String paymentReference
    ) {
        try {
            SePayOrderDetailResponse response = restClient.get()
                    .uri("/v1/order/detail/{orderInvoiceNumber}", paymentReference)
                    .retrieve()
                    .body(SePayOrderDetailResponse.class);

            if (response == null || response.data() == null) {
                log.warn(
                        "[SEPAY-API] Order detail rỗng. paymentReference={}",
                        paymentReference
                );

                throw new IllegalStateException(
                        "SePay không trả về thông tin đơn hàng."
                );
            }

            log.debug(
                    "[SEPAY-API] Order detail OK. paymentReference={}, orderStatus={}",
                    paymentReference,
                    response.data().orderStatus()
            );

            return Optional.of(response.data());

        } catch (RestClientResponseException exception) {
            if (exception.getStatusCode().value() == 404) {
                log.info(
                        "[SEPAY-API] Không tìm thấy order. paymentReference={}",
                        paymentReference
                );

                return Optional.empty();
            }

            log.warn(
                    "[SEPAY-API] Order detail lỗi. paymentReference={}, httpStatus={}, body={}",
                    paymentReference,
                    exception.getStatusCode().value(),
                    truncate(exception.getResponseBodyAsString())
            );

            throw exception;

        } catch (RestClientException exception) {
            log.warn(
                    "[SEPAY-API] Order detail không kết nối được. paymentReference={}, error={}",
                    paymentReference,
                    exception.getMessage()
            );

            throw exception;
        }
    }

    public void cancelOrder(String paymentReference) {
        try {
            restClient.post()
                    .uri("/v1/order/cancel")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of(
                            "order_invoice_number",
                            paymentReference
                    ))
                    .retrieve()
                    .toBodilessEntity();

            log.info(
                    "[SEPAY-API] Hủy đơn thành công. paymentReference={}",
                    paymentReference
            );

        } catch (RestClientResponseException exception) {
            log.warn(
                    "[SEPAY-API] Hủy đơn bị từ chối. paymentReference={}, httpStatus={}, body={}",
                    paymentReference,
                    exception.getStatusCode().value(),
                    truncate(exception.getResponseBodyAsString())
            );

            throw exception;

        } catch (RestClientException exception) {
            log.warn(
                    "[SEPAY-API] Hủy đơn không kết nối được. paymentReference={}, error={}",
                    paymentReference,
                    exception.getMessage()
            );

            throw exception;
        }
    }

    private String truncate(String value) {
        if (value == null) {
            return null;
        }

        return value.length() <= 300
                ? value
                : value.substring(0, 300) + "...";
    }
}
