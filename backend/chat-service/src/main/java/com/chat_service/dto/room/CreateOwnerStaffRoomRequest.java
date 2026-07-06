package com.chat_service.dto.room;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CreateOwnerStaffRoomRequest {

    private Long providerId;

    private Long ownerUserId;

    private Long staffUserId;

    private Long employeeId;
}
