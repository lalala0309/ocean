package com.chat_service.dto.room;

import java.util.List;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Builder
public class MyChatRoomPageResponse {

    private List<MyChatRoomResponse> rooms;

    private Integer page;

    private Integer size;

    private Boolean hasMore;
}
