package com.thienpm.footballclub.storage;

import java.util.Map;

/** Hướng dẫn trung lập để client upload: gửi bằng method nào, tới URL nào, kèm gì. */
public record UploadTicket(
        String key,
        String method,                 // "POST" hoặc "PUT"
        String url,
        Map<String, String> fields,    // dùng cho POST form-data
        Map<String, String> headers    // dùng cho PUT
) {}
