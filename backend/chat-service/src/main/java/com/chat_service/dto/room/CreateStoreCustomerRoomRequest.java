package com.chat_service.dto.room;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CreateStoreCustomerRoomRequest {

    private Long providerId;

    private Long customerId;

}
