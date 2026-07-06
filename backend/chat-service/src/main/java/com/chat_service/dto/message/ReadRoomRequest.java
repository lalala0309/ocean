package com.chat_service.dto.message;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ReadRoomRequest {

    private Long roomId;

    private Long userId;

}
