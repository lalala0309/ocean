package com.call_service.controller;

import java.time.LocalDateTime;

import org.springframework.messaging.handler.annotation.MessageExceptionHandler;
import org.springframework.messaging.simp.annotation.SendToUser;
import org.springframework.stereotype.Controller;

import com.call_service.dto.StompErrorDTO;
import com.call_service.exception.CallConflictException;
import com.call_service.exception.CallForbiddenException;
import com.call_service.exception.ResourceNotFoundException;

import lombok.extern.slf4j.Slf4j;

@Slf4j
@Controller
public class CallWebSocketExceptionHandler {

    /**
     * Lỗi sẽ được gửi riêng về user tạo request tại:
     *
     * /user/queue/call-errors
     */
    @MessageExceptionHandler({
            CallConflictException.class,
            CallForbiddenException.class,
            ResourceNotFoundException.class,
            IllegalArgumentException.class,
            IllegalStateException.class
    })
    @SendToUser(
            value = "/queue/call-errors",
            broadcast = false
    )
    public StompErrorDTO handleKnownException(
            Exception exception
    ) {
        log.warn(
                "Call WebSocket request bị từ chối: {}",
                exception.getMessage()
        );

        return new StompErrorDTO(
                exception.getMessage(),
                LocalDateTime.now()
        );
    }

    @MessageExceptionHandler(Exception.class)
    @SendToUser(
            value = "/queue/call-errors",
            broadcast = false
    )
    public StompErrorDTO handleUnexpectedException(
            Exception exception
    ) {
        log.error(
                "Call WebSocket gặp lỗi ngoài dự kiến",
                exception
        );

        return new StompErrorDTO(
                "Call Service gặp lỗi khi xử lý yêu cầu",
                LocalDateTime.now()
        );
    }
}