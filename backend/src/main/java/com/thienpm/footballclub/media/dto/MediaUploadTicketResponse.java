package com.thienpm.footballclub.media.dto;

import com.thienpm.footballclub.storage.UploadTicket;

public record MediaUploadTicketResponse(
        Long mediaId,
        UploadTicket ticket
) {
}
