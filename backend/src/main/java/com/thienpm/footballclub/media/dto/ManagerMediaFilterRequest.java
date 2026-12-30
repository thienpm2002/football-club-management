package com.thienpm.footballclub.media.dto;

import com.thienpm.footballclub.media.enums.ModerationStatus;
import com.thienpm.footballclub.media.enums.UploadStatus;
import com.thienpm.footballclub.storage.StorageVisibility;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ManagerMediaFilterRequest extends MediaFilterRequest {

    private StorageVisibility visibility;

    /** Bỏ trống thì không gồm media DELETED. */
    private ModerationStatus moderationStatus;

    private UploadStatus uploadStatus;
}
