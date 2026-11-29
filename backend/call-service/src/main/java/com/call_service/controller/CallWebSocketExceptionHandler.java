package com.call_service.controller;

import java.time.LocalDateTime;

import org.springframework.messaging.handler.annotation.MessageExceptionHandler;
import org.springframework.messaging.simp.annotation.SendToUser;
import org.springframework.web.bind.annotation.ControllerAdvice;

import com.call_service.dto.StompErrorDTO;
import com.call_service.exception.CallConflictException;
import com.call_service.exception.CallForbiddenException;
import com.call_service.exception.ResourceNotFoundException;

import lombok.extern.slf4j.Slf4j;

@Slf4j
@ControllerAdvice
public class CallWebSocketExceptionHandler {

    /*
     * Chỉ gửi lỗi về đúng session đã gửi request.
     * Không gửi lỗi đến toàn bộ thiết bị của tài khoản.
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
                "Call Service gặp lỗi khi xử lý WebSocket",
                exception
        );

        return new StompErrorDTO(
                "Call Service gặp lỗi khi xử lý yêu cầu",
                LocalDateTime.now()
        );
    }
}