package com.thienpm.footballclub.common.exception;

import com.thienpm.footballclub.common.cookie.RefreshTokenCookieService;
import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.response.ApiErrorDetail;
import com.thienpm.footballclub.common.response.ApiErrorResponse;
import com.thienpm.footballclub.common.validation.ValidationErrorCodeMapper;
import com.thienpm.footballclub.storage.StorageException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.authorization.AuthorizationDeniedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.time.Instant;
import java.util.List;

@Slf4j
@RestControllerAdvice
@RequiredArgsConstructor
public class GlobalExceptionHandler {

    private final RefreshTokenCookieService refreshTokenCookieService;

    // Xử lý Validation Error
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiErrorResponse> handleValidationException(
            MethodArgumentNotValidException ex,
            HttpServletRequest request
    ) {
        List<ApiErrorDetail> errors = ex.getBindingResult()
                .getFieldErrors()
                .stream()
                .map(fieldError -> new ApiErrorDetail(
                        fieldError.getField(),
                        ValidationErrorCodeMapper.map(fieldError.getCode()),
                        fieldError.getDefaultMessage()
                ))
                .toList();

        ApiErrorResponse body = new ApiErrorResponse(
                false,
                "Validation failed.",
                "VALIDATION_ERROR",
                errors,
                Instant.now(),
                request.getRequestURI()
        );

        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(body);
    }

    // Xử lý lỗi validation trên PathVariable, RequestParam
    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ApiErrorResponse> handleConstraintViolationException(
            ConstraintViolationException ex,
            HttpServletRequest request
    ) {
        List<ApiErrorDetail> errors = ex.getConstraintViolations()
                .stream()
                .map(violation -> {
                    String field = violation.getPropertyPath().toString();

                    String constraintName = violation
                            .getConstraintDescriptor()
                            .getAnnotation()
                            .annotationType()
                            .getSimpleName();

                    return new ApiErrorDetail(
                            field,
                            ValidationErrorCodeMapper.map(constraintName),
                            violation.getMessage()
                    );
                })
                .toList();

        ApiErrorResponse body = new ApiErrorResponse(
                false,
                "Validation failed.",
                "VALIDATION_ERROR",
                errors,
                Instant.now(),
                request.getRequestURI()
        );

        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(body);
    }

    // Xử lý lỗi chuyển kiểu PathVariable, RequestParam
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ApiErrorResponse> handleTypeMismatchException(
            MethodArgumentTypeMismatchException ex,
            HttpServletRequest request
    ) {
        String message = "Tham số '" + ex.getName()
                + "' không đúng định dạng.";

        if (ex.getRequiredType() != null
                && ex.getRequiredType().equals(Long.class)) {
            message = "Tham số '" + ex.getName()
                    + "' phải là số nguyên.";
        }

        ApiErrorDetail error = new ApiErrorDetail(
                ex.getName(),
                "INVALID_TYPE",
                message
        );

        ApiErrorResponse body = new ApiErrorResponse(
                false,
                "Validation failed.",
                "VALIDATION_ERROR",
                List.of(error),
                Instant.now(),
                request.getRequestURI()
        );

        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(body);
    }

    // Xử lý các lỗi không tìm thấy tài nguyên
    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<ApiErrorResponse> handleNoResourceFoundException(
            NoResourceFoundException ex,
            HttpServletRequest request
    ) {
        ApiErrorResponse body = new ApiErrorResponse(
                false,
                "The requested endpoint was not found.",
                "ENDPOINT_NOT_FOUND",
                List.of(),
                Instant.now(),
                request.getRequestURI()
        );

        return ResponseEntity
                .status(HttpStatus.NOT_FOUND)
                .body(body);
    }

    // Xử lý lỗi không đủ quyền truy cập
    @ExceptionHandler(AuthorizationDeniedException.class)
    public ResponseEntity<ApiErrorResponse> handleAuthorizationDenied(
            AuthorizationDeniedException ex,
            HttpServletRequest request
    ) {
        BusinessErrorCode errorCode = BusinessErrorCode.FORBIDDEN;

        log.warn(
                "Access denied. method={}, path={}",
                request.getMethod(),
                request.getRequestURI()
        );

        ApiErrorResponse body = new ApiErrorResponse(
                false,
                errorCode.getMessage(),
                errorCode.getCode(),
                List.of(),
                Instant.now(),
                request.getRequestURI()
        );

        return ResponseEntity
                .status(errorCode.getStatus())
                .body(body);
    }

    @ExceptionHandler({
            HttpMessageNotReadableException.class,
            MissingServletRequestParameterException.class
    })
    public ResponseEntity<ApiErrorResponse> handleBadRequest(
            Exception ex,
            HttpServletRequest request
    ) {
        return buildError(HttpStatus.BAD_REQUEST, "Dữ liệu gửi lên không hợp lệ.",
                "INVALID_REQUEST", request);
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ApiErrorResponse> handleMethodNotSupported(
            HttpRequestMethodNotSupportedException ex,
            HttpServletRequest request
    ) {
        return buildError(HttpStatus.METHOD_NOT_ALLOWED, "Phương thức không được hỗ trợ.",
                "METHOD_NOT_ALLOWED", request);
    }


    // Xử lý các lỗi nghiệp vụ
    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<ApiErrorResponse> handleBusinessException(
            BusinessException ex,
            HttpServletRequest request
    ) {
        BusinessErrorCode errorCode = ex.getErrorCode();

        ApiErrorResponse body = new ApiErrorResponse(
                false,
                errorCode.getMessage(),
                errorCode.getCode(),
                List.of(),
                Instant.now(),
                request.getRequestURI()
        );

        ResponseEntity.BodyBuilder response = ResponseEntity
                .status(errorCode.getStatus());

        // Chỉ xóa refresh cookie khi refresh token không còn hợp lệ
        // hoặc bị phát hiện sử dụng lại trên endpoint refresh.
        if (isRefreshEndpoint(request)
                && (errorCode == BusinessErrorCode.INVALID_REFRESH_TOKEN
                || errorCode == BusinessErrorCode.REFRESH_TOKEN_REUSE)) {

            response.header(
                    HttpHeaders.SET_COOKIE,
                    refreshTokenCookieService.clearRefreshCookie().toString()
            );
        }

        return response.body(body);
    }

    // Xử lý lỗi từ storage (Cloudinary, R2, S3...)
    @ExceptionHandler(StorageException.class)
    public ResponseEntity<ApiErrorResponse> handleStorageException(
            StorageException ex,
            HttpServletRequest request
    ) {
        ApiErrorResponse body = new ApiErrorResponse(
                false,
                "Đã xảy ra lỗi khi xử lý tệp.",
                "STORAGE_ERROR",
                List.of(),
                Instant.now(),
                request.getRequestURI()
        );

        log.error(
                "Storage operation failed. method={}, path={}",
                request.getMethod(),
                request.getRequestURI(),
                ex
        );

        return ResponseEntity
                .status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(body);
    }

    // Xử lý các lỗi không mong muốn (500 Internal Server Error)
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiErrorResponse> handleGlobalException(
            Exception ex,
            HttpServletRequest request
    ) {
        ApiErrorResponse body = new ApiErrorResponse(
                false,
                "Internal server error.",
                "INTERNAL_SERVER_ERROR",
                List.of(),
                Instant.now(),
                request.getRequestURI()
        );

        log.error(
                "Unhandled exception. method={}, path={}",
                request.getMethod(),
                request.getRequestURI(),
                ex
        );

        return ResponseEntity
                .status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(body);
    }

    private boolean isRefreshEndpoint(HttpServletRequest request) {
        return request.getRequestURI().endsWith("/api/v1/auth/refresh");
    }

    private ResponseEntity<ApiErrorResponse> buildError(
            HttpStatus status,
            String message,
            String code,
            HttpServletRequest request
    ) {
        return ResponseEntity.status(status).body(new ApiErrorResponse(
                false, message, code, List.of(), Instant.now(), request.getRequestURI()
        ));
    }

}
