package com.thienpm.footballclub.media.dto;

import com.thienpm.footballclub.common.request.PaginationRequest;
import com.thienpm.footballclub.storage.MediaKind;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class MediaFilterRequest extends PaginationRequest {

    @Size(max = 100, message = "Từ khóa tìm kiếm không được vượt quá 100 ký tự.")
    private String keyword;

    private MediaKind mediaType;

    /** Lấy mọi media của sự kiện, gồm cả media của các trận thuộc sự kiện đó. */
    @Positive(message = "ID sự kiện phải là số nguyên dương.")
    private Long eventId;

    @Positive(message = "ID trận đấu phải là số nguyên dương.")
    private Long matchId;

    /** true: chỉ lấy media đã gắn với một trận đấu. */
    private Boolean hasMatch;
}
