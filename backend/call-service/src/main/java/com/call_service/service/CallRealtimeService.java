package com.call_service.service;

import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import com.call_service.dto.CallRealtimeEventDTO;
import com.call_service.dto.CallSessionResponseDTO;
import com.call_service.dto.CallSignalResponseDTO;
import com.call_service.entity.CallEventType;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class CallRealtimeService {

    private final SimpMessagingTemplate
            messagingTemplate;

    public void sendCallEvent(
            Long userId,
            CallEventType eventType,
            CallSessionResponseDTO callDTO
    ) {
        CallRealtimeEventDTO eventDTO =
                new CallRealtimeEventDTO(
                        eventType,
                        callDTO
                );

        messagingTemplate.convertAndSendToUser(
                userId.toString(),
                "/queue/call-events",
                eventDTO
        );
    }

    public void sendSignal(
            Long userId,
            CallSignalResponseDTO signalDTO
    ) {
        messagingTemplate.convertAndSendToUser(
                userId.toString(),
                "/queue/call-signals",
                signalDTO
        );
    }
}