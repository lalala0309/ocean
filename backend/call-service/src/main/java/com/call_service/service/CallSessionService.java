package com.call_service.service;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.call_service.client.BookingClient;
import com.call_service.dto.BookingCallAccessResponseDTO;
import com.call_service.dto.CallSessionResponseDTO;
import com.call_service.dto.CallSignalRequestDTO;
import com.call_service.dto.CallSignalResponseDTO;
import com.call_service.entity.CallEventType;
import com.call_service.entity.CallSession;
import com.call_service.entity.CallStatus;
import com.call_service.entity.CallType;
import com.call_service.exception.CallConflictException;
import com.call_service.exception.CallForbiddenException;
import com.call_service.exception.ResourceNotFoundException;
import com.call_service.repository.CallSessionRepository;
import com.call_service.security.CurrentUserService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class CallSessionService {

    private static final long RING_TIMEOUT_SECONDS = 30L;

    private static final Set<CallStatus> ACTIVE_STATUSES =
            EnumSet.of(
                    CallStatus.RINGING,
                    CallStatus.ACCEPTED
            );

    private final CallSessionRepository callSessionRepository;

    private final BookingClient bookingClient;

    private final CurrentUserService currentUserService;

    private final CallRealtimeService callRealtimeService;

    private final CallTimeoutService callTimeoutService;

    /**
     * Tạo cuộc gọi.
     *
     * Người gọi được lấy trực tiếp từ JWT.
     * Người nhận được suy ra từ booking-service,
     * frontend không được tự truyền receiverId.
     */
    @Transactional
    public CallSessionResponseDTO createCallSession(
            Long bookingId,
            CallType callType,
            String authorizationHeader
            
    ) {
        System.out.println(
        "=== CREATE CALL START ==="
        );

        System.out.println(
                "bookingId = " + bookingId
        );

        System.out.println(
                "authorizationHeader exists = "
                        + (authorizationHeader != null)
        );
        Long callerId =
                currentUserService.getCurrentUserId();
        System.out.println(
        "callerId = " + callerId
);

        BookingCallAccessResponseDTO access =
                bookingClient.getCallAccess(
                        bookingId,
                        authorizationHeader
                );
        System.out.println(
        "call access = " + access
        );

        validateBookingAccess(access);

        Long receiverId =
                resolveReceiverId(
                        callerId,
                        access
                );

        if (callerId.equals(receiverId)) {
            throw new CallConflictException(
                    "Không thể gọi cho chính mình"
            );
        }

        /*
         * Khóa các cuộc gọi đang hoạt động của booking.
         *
         * Lưu ý: query lock chưa đủ để chống hoàn toàn
         * hai transaction cùng insert khi chưa có bản ghi.
         * Vì vậy bên dưới vẫn cần unique constraint tại MySQL.
         */
        List<CallSession> activeCalls =
                callSessionRepository
                        .findActiveCallsForUpdate(
                                bookingId,
                                ACTIVE_STATUSES
                        );

        if (!activeCalls.isEmpty()) {
            throw new CallConflictException(
                    "Booking đang có cuộc gọi hoạt động"
            );
        }

        LocalDateTime now =
                LocalDateTime.now();

        CallSession callSession =
                new CallSession();

        callSession.setBookingId(bookingId);
        callSession.setCallerId(callerId);
        callSession.setReceiverId(receiverId);

        callSession.setCallType(
                callType == null
                        ? CallType.AUDIO
                        : callType
        );

        callSession.setStatus(
                CallStatus.RINGING
        );

        callSession.setStartedAt(now);

        callSession.setRingExpiresAt(
                now.plusSeconds(
                        RING_TIMEOUT_SECONDS
                )
        );

        CallSession saved =
                callSessionRepository
                        .saveAndFlush(callSession);

        CallSessionResponseDTO responseDTO =
                toResponseDTO(saved);

        /*
         * Gửi popup cuộc gọi đến cho receiver.
         */
        callRealtimeService.sendCallEvent(
                receiverId,
                CallEventType.INCOMING_CALL,
                responseDTO
        );

        /*
         * Xác nhận cho caller rằng phiên gọi đã được tạo.
         */
        callRealtimeService.sendCallEvent(
                callerId,
                CallEventType.CALL_CREATED,
                responseDTO
        );

        callTimeoutService.scheduleTimeout(
                saved.getCallSessionId(),
                saved.getRingExpiresAt()
        );

        return responseDTO;
    }

    /**
     * Chỉ receiver mới được nhận cuộc gọi.
     */
    @Transactional
    public CallSessionResponseDTO acceptCall(
            Long callSessionId,
            Long currentUserId
    ) {
        CallSession callSession =
                getCallForUpdateOrThrow(
                        callSessionId
                );

        assertReceiver(
                callSession,
                currentUserId
        );

        assertRinging(callSession);

        LocalDateTime now =
                LocalDateTime.now();

        /*
         * Dùng !now.isBefore(expiresAt) để bao gồm cả
         * trường hợp now bằng chính xác expiresAt.
         */
        if (!now.isBefore(
                callSession.getRingExpiresAt()
        )) {
            throw new CallConflictException(
                    "Cuộc gọi đã hết thời gian chờ"
            );
        }

        callSession.setStatus(
                CallStatus.ACCEPTED
        );

        callSession.setAcceptedAt(now);

        CallSession saved =
                callSessionRepository
                        .saveAndFlush(callSession);

        /*
         * Không cần giữ task timeout nữa.
         */
        callTimeoutService.cancelTimeout(
                callSessionId
        );

        CallSessionResponseDTO responseDTO =
                toResponseDTO(saved);

        notifyBoth(
                saved,
                CallEventType.CALL_ACCEPTED,
                responseDTO
        );

        return responseDTO;
    }

    /**
     * Chỉ receiver mới được từ chối cuộc gọi.
     */
    @Transactional
    public CallSessionResponseDTO rejectCall(
            Long callSessionId,
            Long currentUserId
    ) {
        CallSession callSession =
                getCallForUpdateOrThrow(
                        callSessionId
                );

        assertReceiver(
                callSession,
                currentUserId
        );

        assertRinging(callSession);

        LocalDateTime now =
                LocalDateTime.now();

        callSession.setStatus(
                CallStatus.REJECTED
        );

        callSession.setEndedAt(now);
        callSession.setEndedById(currentUserId);
        callSession.setDurationSeconds(0L);

        CallSession saved =
                callSessionRepository
                        .saveAndFlush(callSession);

        callTimeoutService.cancelTimeout(
                callSessionId
        );

        CallSessionResponseDTO responseDTO =
                toResponseDTO(saved);

        notifyBoth(
                saved,
                CallEventType.CALL_REJECTED,
                responseDTO
        );

        return responseDTO;
    }

    /**
     * Chỉ caller mới được hủy khi cuộc gọi đang RINGING.
     */
    @Transactional
    public CallSessionResponseDTO cancelCall(
            Long callSessionId,
            Long currentUserId
    ) {
        CallSession callSession =
                getCallForUpdateOrThrow(
                        callSessionId
                );

        assertCaller(
                callSession,
                currentUserId
        );

        assertRinging(callSession);

        LocalDateTime now =
                LocalDateTime.now();

        callSession.setStatus(
                CallStatus.CANCELLED
        );

        callSession.setEndedAt(now);
        callSession.setEndedById(currentUserId);
        callSession.setDurationSeconds(0L);

        CallSession saved =
                callSessionRepository
                        .saveAndFlush(callSession);

        callTimeoutService.cancelTimeout(
                callSessionId
        );

        CallSessionResponseDTO responseDTO =
                toResponseDTO(saved);

        notifyBoth(
                saved,
                CallEventType.CALL_CANCELLED,
                responseDTO
        );

        return responseDTO;
    }

    /**
     * Chỉ kết thúc cuộc gọi đã ACCEPTED.
     *
     * Cả caller và receiver đều có quyền kết thúc.
     */
    @Transactional
    public CallSessionResponseDTO endCall(
            Long callSessionId,
            Long currentUserId
    ) {
        CallSession callSession =
                getCallForUpdateOrThrow(
                        callSessionId
                );

        assertParticipant(
                callSession,
                currentUserId
        );

        /*
         * Giúp thao tác end có tính idempotent.
         * Nếu frontend gửi lặp do mạng chậm,
         * backend trả trạng thái hiện tại thay vì lỗi.
         */
        if (callSession.getStatus()
                == CallStatus.ENDED) {

            return toResponseDTO(
                    callSession
            );
        }

        if (callSession.getStatus()
                != CallStatus.ACCEPTED) {

            throw new CallConflictException(
                    "Chỉ có thể kết thúc cuộc gọi đã được nhận"
            );
        }

        LocalDateTime endedAt =
                LocalDateTime.now();

        callSession.setStatus(
                CallStatus.ENDED
        );

        callSession.setEndedAt(endedAt);
        callSession.setEndedById(currentUserId);

        long durationSeconds =
                Duration.between(
                        callSession.getAcceptedAt(),
                        endedAt
                ).getSeconds();

        callSession.setDurationSeconds(
                Math.max(
                        durationSeconds,
                        0L
                )
        );

        CallSession saved =
                callSessionRepository
                        .saveAndFlush(callSession);

        callTimeoutService.cancelTimeout(
                callSessionId
        );

        CallSessionResponseDTO responseDTO =
                toResponseDTO(saved);

        notifyBoth(
                saved,
                CallEventType.CALL_ENDED,
                responseDTO
        );

        return responseDTO;
    }

    /**
     * Chuyển tiếp WebRTC signal.
     *
     * Không nhận targetUserId từ frontend.
     * Backend tự xác định người còn lại trong cuộc gọi.
     */
    @Transactional(readOnly = true)
    public void forwardSignal(
            CallSignalRequestDTO requestDTO,
            Long currentUserId
    ) {
        CallSession callSession =
                callSessionRepository
                        .findById(
                                requestDTO.callSessionId()
                        )
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Không tìm thấy cuộc gọi"
                                )
                        );

        assertParticipant(
                callSession,
                currentUserId
        );

        if (callSession.getStatus()
                != CallStatus.ACCEPTED) {

            throw new CallConflictException(
                    "Chỉ gửi signal khi cuộc gọi đã được nhận"
            );
        }

        Long targetUserId =
                currentUserId.equals(
                        callSession.getCallerId()
                )
                        ? callSession.getReceiverId()
                        : callSession.getCallerId();

        CallSignalResponseDTO responseDTO =
                new CallSignalResponseDTO(
                        callSession.getCallSessionId(),
                        currentUserId,
                        requestDTO.signalType(),
                        requestDTO.payload()
                );

        callRealtimeService.sendSignal(
                targetUserId,
                responseDTO
        );
    }

    @Transactional(readOnly = true)
    public CallSessionResponseDTO getCallSession(
            Long callSessionId
    ) {
        Long currentUserId =
                currentUserService.getCurrentUserId();

        CallSession callSession =
                callSessionRepository
                        .findById(callSessionId)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Không tìm thấy cuộc gọi"
                                )
                        );

        assertParticipant(
                callSession,
                currentUserId
        );

        return toResponseDTO(
                callSession
        );
    }

    @Transactional(readOnly = true)
    public List<CallSessionResponseDTO>
    getBookingCallHistory(
            Long bookingId,
            String authorizationHeader
    ) {
        BookingCallAccessResponseDTO access =
                bookingClient.getCallAccess(
                        bookingId,
                        authorizationHeader
                );

        if (access == null
                || !access.participant()) {

            throw new CallForbiddenException(
                    "Bạn không thuộc booking này"
            );
        }

        return callSessionRepository
                .findByBookingIdOrderByCreatedAtDesc(
                        bookingId
                )
                .stream()
                .map(this::toResponseDTO)
                .toList();
    }

    private void validateBookingAccess(
            BookingCallAccessResponseDTO access
    ) {
        if (access == null) {
            throw new IllegalStateException(
                    "Booking Service không trả dữ liệu"
            );
        }

        if (!access.participant()) {
            throw new CallForbiddenException(
                    "Bạn không thuộc booking này"
            );
        }

        if (!access.canCreateCall()) {
            throw new CallConflictException(
                    "Booking đang ở trạng thái "
                            + access.bookingStatus()
                            + " nên không thể gọi"
            );
        }

        if (access.customerId() == null) {
            throw new IllegalStateException(
                    "Booking thiếu customerId"
            );
        }

        if (access.executorId() == null) {
            throw new CallConflictException(
                    "Booking chưa xác định người thực hiện"
            );
        }
    }

    private void notifyBoth(
            CallSession callSession,
            CallEventType eventType,
            CallSessionResponseDTO responseDTO
    ) {
        callRealtimeService.sendCallEvent(
                callSession.getCallerId(),
                eventType,
                responseDTO
        );

        /*
         * Phòng trường hợp dữ liệu lỗi caller = receiver.
         * Không gửi cùng một event hai lần.
         */
        if (!callSession.getCallerId().equals(
                callSession.getReceiverId()
        )) {
            callRealtimeService.sendCallEvent(
                    callSession.getReceiverId(),
                    eventType,
                    responseDTO
            );
        }
    }

    private Long resolveReceiverId(
            Long callerId,
            BookingCallAccessResponseDTO access
    ) {
        if (callerId.equals(
                access.customerId()
        )) {
            return access.executorId();
        }

        if (callerId.equals(
                access.executorId()
        )) {
            return access.customerId();
        }

        throw new CallForbiddenException(
                "Bạn không phải khách hoặc người thực hiện booking"
        );
    }

    private void assertCaller(
            CallSession callSession,
            Long currentUserId
    ) {
        if (!currentUserId.equals(
                callSession.getCallerId()
        )) {
            throw new CallForbiddenException(
                    "Chỉ người gọi mới được hủy cuộc gọi"
            );
        }
    }

    private void assertReceiver(
            CallSession callSession,
            Long currentUserId
    ) {
        if (!currentUserId.equals(
                callSession.getReceiverId()
        )) {
            throw new CallForbiddenException(
                    "Chỉ người nhận mới được thực hiện thao tác này"
            );
        }
    }

    private void assertParticipant(
            CallSession callSession,
            Long userId
    ) {
        boolean isParticipant =
                userId.equals(
                        callSession.getCallerId()
                )
                        || userId.equals(
                                callSession.getReceiverId()
                        );

        if (!isParticipant) {
            throw new CallForbiddenException(
                    "Bạn không thuộc cuộc gọi này"
            );
        }
    }

    private void assertRinging(
            CallSession callSession
    ) {
        if (callSession.getStatus()
                != CallStatus.RINGING) {

            throw new CallConflictException(
                    "Cuộc gọi không còn ở trạng thái chờ"
            );
        }
    }

    private CallSession getCallForUpdateOrThrow(
            Long callSessionId
    ) {
        return callSessionRepository
                .findByIdForUpdate(
                        callSessionId
                )
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Không tìm thấy cuộc gọi"
                        )
                );
    }

    private CallSessionResponseDTO toResponseDTO(
            CallSession callSession
    ) {
        return new CallSessionResponseDTO(
                callSession.getCallSessionId(),
                callSession.getBookingId(),
                callSession.getCallerId(),
                callSession.getReceiverId(),
                callSession.getCallType(),
                callSession.getStatus(),
                callSession.getStartedAt(),
                callSession.getRingExpiresAt(),
                callSession.getAcceptedAt(),
                callSession.getEndedAt(),
                callSession.getEndedById(),
                callSession.getDurationSeconds()
        );
    }


    @Transactional(readOnly = true)
        public CallSessionResponseDTO getMyActiveCall() {
        Long currentUserId =
                currentUserService
                        .getCurrentUserId();

        List<CallSession> activeCalls =
                callSessionRepository
                        .findActiveCallsByUserId(
                                currentUserId,
                                ACTIVE_STATUSES
                        );

        if (activeCalls.isEmpty()) {
                return null;
        }

        CallSession activeCall =
                activeCalls.get(0);

        return toResponseDTO(
                activeCall
        );
        }
}