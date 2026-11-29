package com.call_service.service;

import java.security.Principal;

import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@RequiredArgsConstructor
public class CallSocketDisconnectListener {

    private final CallSessionService
            callSessionService;

    @EventListener
    public void handleDisconnect(
            SessionDisconnectEvent event
    ) {
        Principal principal =
                event.getUser();

        if (principal == null
                || principal.getName() == null) {

            return;
        }

        try {

            Long userId =
                    Long.valueOf(
                            principal.getName()
                    );

            String socketSessionId =
                    event.getSessionId();

            callSessionService
                    .handleDisconnectedSession(
                            userId,
                            socketSessionId
                    );

        } catch (Exception exception) {

            log.error(
                    "Không thể xử lý call khi disconnect",
                    exception
            );
        }
    }
}