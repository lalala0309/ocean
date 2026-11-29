package com.call_service.service;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import java.util.Objects;

import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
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

    @jakarta.persistence.PersistenceContext
    private jakarta.persistence.EntityManager entityManager;

        @Transactional
        public CallSessionResponseDTO createCallSession(
                Long bookingId,
                CallType callType,
                String authorizationHeader,
                String socketSessionId
        ) {
        Long callerId =
                currentUserService.getCurrentUserId();

        /*
        * Kiểm tra kết nối thực sự thuộc tài khoản.
        */
        callRealtimeService.assertSocketSession(
                callerId,
                socketSessionId
        );

        BookingCallAccessResponseDTO access =
                bookingClient.getCallAccess(
                        bookingId,
                        authorizationHeader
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

        callSession.setBookingId(
                bookingId
        );

        callSession.setCallerId(
                callerId
        );

        callSession.setReceiverId(
                receiverId
        );

        /*
        * Chỉ thiết bị tạo cuộc gọi được tham gia.
        */
        callSession.setCallerSocketSessionId(
                socketSessionId
        );

        /*
        * Chưa xác định thiết bị nhận.
        */
        callSession.setReceiverSocketSessionId(
                null
        );

        callSession.setCallType(
                callType == null
                        ? CallType.AUDIO
                        : callType
        );

        callSession.setStatus(
                CallStatus.RINGING
        );

        callSession.setStartedAt(
                now
        );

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

        afterCommit(() -> {

                callTimeoutService.scheduleTimeout(
                        saved.getCallSessionId(),
                        saved.getRingExpiresAt()
                );

                /*
                * Tất cả thiết bị người nhận cùng đổ chuông.
                */
                callRealtimeService.sendCallEvent(
                        receiverId,
                        CallEventType.INCOMING_CALL,
                        responseDTO
                );

                /*
                * Chỉ thiết bị thực hiện cuộc gọi
                * nhận CALL_CREATED.
                */
                callRealtimeService.sendCallEventToSession(
                        callerId,
                        socketSessionId,
                        CallEventType.CALL_CREATED,
                        responseDTO
                );
        });

        return responseDTO;
        }

        @Transactional
        public CallSessionResponseDTO acceptCall(
                Long callSessionId,
                Long currentUserId,
                String socketSessionId
        ) {
        CallSession callSession =
                getCallForUpdateOrThrow(
                        callSessionId
                );

        assertReceiver(
                callSession,
                currentUserId
        );

        callRealtimeService.assertSocketSession(
                currentUserId,
                socketSessionId
        );

        /*
        * Cho phép cùng thiết bị gửi lại accept
        * nếu request trước đã thành công.
        */
        if (callSession.getStatus()
                == CallStatus.ACCEPTED) {

                if (Objects.equals(
                        socketSessionId,
                        callSession.getReceiverSocketSessionId()
                )) {

                CallSessionResponseDTO responseDTO =
                        toResponseDTO(callSession);

                afterCommit(() ->
                        callRealtimeService
                                .sendCallEventToSession(
                                        currentUserId,
                                        socketSessionId,
                                        CallEventType.CALL_ACCEPTED,
                                        responseDTO
                                )
                );

                return responseDTO;
                }

                /*
                * Thiết bị khác đã bắt máy trước.
                */
                CallSessionResponseDTO responseDTO =
                        toResponseDTO(callSession);

                afterCommit(() ->
                        callRealtimeService
                                .sendCallEventToSession(
                                        currentUserId,
                                        socketSessionId,
                                        CallEventType.CALL_ANSWERED_ELSEWHERE,
                                        responseDTO
                                )
                );

                return responseDTO;
        }

        assertRinging(callSession);

        LocalDateTime now =
                LocalDateTime.now();

        if (!now.isBefore(
                callSession.getRingExpiresAt()
        )) {

                throw new CallConflictException(
                        "Cuộc gọi đã hết thời gian chờ"
                );
        }

        /*
        * Lưu chính xác thiết bị đã bắt máy.
        */
        callSession.setReceiverSocketSessionId(
                socketSessionId
        );

        callSession.setStatus(
                CallStatus.ACCEPTED
        );

        callSession.setAcceptedAt(
                now
        );

        CallSession saved =
                callSessionRepository
                        .saveAndFlush(callSession);

        CallSessionResponseDTO responseDTO =
                toResponseDTO(saved);

        afterCommit(() -> {

                callTimeoutService.cancelTimeout(
                        callSessionId
                );

                /*
                * Các thiết bị khác tự đóng popup.
                */
                callRealtimeService
                        .sendCallEventToOtherSessions(
                                saved.getReceiverId(),
                                socketSessionId,
                                CallEventType.CALL_ANSWERED_ELSEWHERE,
                                responseDTO
                        );

                /*
                * Xác nhận cho thiết bị đã bắt máy.
                */
                callRealtimeService
                        .sendCallEventToSession(
                                saved.getReceiverId(),
                                socketSessionId,
                                CallEventType.CALL_ACCEPTED,
                                responseDTO
                        );

                /*
                * Xác nhận cho thiết bị thực hiện cuộc gọi.
                */
                callRealtimeService
                        .sendCallEventToSession(
                                saved.getCallerId(),
                                saved.getCallerSocketSessionId(),
                                CallEventType.CALL_ACCEPTED,
                                responseDTO
                        );
        });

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

        afterCommit(() -> callTimeoutService.cancelTimeout(callSessionId));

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
                Long currentUserId,
                String socketSessionId
        ){
        CallSession callSession =
                getCallForUpdateOrThrow(
                        callSessionId
                );

        assertCallerSocketSession(
                callSession,
                currentUserId,
                socketSessionId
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

        afterCommit(() -> callTimeoutService.cancelTimeout(callSessionId));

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
                Long currentUserId,
                String socketSessionId
        ){
        CallSession callSession =
                getCallForUpdateOrThrow(
                        callSessionId
                );

        assertParticipantSocketSession(
                callSession,
                currentUserId,
                socketSessionId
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

        afterCommit(() -> callTimeoutService.cancelTimeout(callSessionId));

        CallSessionResponseDTO responseDTO =
                toResponseDTO(saved);

        notifyBoth(
                saved,
                CallEventType.CALL_ENDED,
                responseDTO
        );

        return responseDTO;
    }

        @Transactional(readOnly = true)
        public void forwardSignal(
                CallSignalRequestDTO requestDTO,
                Long currentUserId,
                String socketSessionId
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

        /*
        * Kiểm tra cả tài khoản và thiết bị.
        */
        assertParticipantSocketSession(
                callSession,
                currentUserId,
                socketSessionId
        );

        if (callSession.getStatus()
                != CallStatus.ACCEPTED) {

                throw new CallConflictException(
                        "Chỉ gửi signal khi cuộc gọi đã được nhận"
                );
        }

        Long targetUserId;

        String targetSocketSessionId;

        if (currentUserId.equals(
                callSession.getCallerId()
        )) {

                targetUserId =
                        callSession.getReceiverId();

                targetSocketSessionId =
                        callSession.getReceiverSocketSessionId();

        } else {

                targetUserId =
                        callSession.getCallerId();

                targetSocketSessionId =
                        callSession.getCallerSocketSessionId();
        }

        CallSignalResponseDTO responseDTO =
                new CallSignalResponseDTO(
                        callSession.getCallSessionId(),
                        currentUserId,
                        requestDTO.signalType(),
                        requestDTO.payload()
                );

        /*
        * Không gửi WebRTC đến toàn bộ tài khoản.
        */
        callRealtimeService.sendSignalToSession(
                targetUserId,
                targetSocketSessionId,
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
        Long callerId =
                callSession.getCallerId();

        Long receiverId =
                callSession.getReceiverId();

        afterCommit(() -> {

                callRealtimeService.sendCallEvent(
                        callerId,
                        eventType,
                        responseDTO
                );

                if (!callerId.equals(receiverId)) {

                callRealtimeService.sendCallEvent(
                        receiverId,
                        eventType,
                        responseDTO
                );
                }
        });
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
        public CallSessionResponseDTO getMyActiveCall(
                String socketSessionId
        ) {
        Long currentUserId =
                currentUserService.getCurrentUserId();

        if (socketSessionId == null
                || socketSessionId.isBlank()) {

                return null;
        }

        callRealtimeService.assertSocketSession(
                currentUserId,
                socketSessionId
        );

        List<CallSession> activeCalls =
                callSessionRepository
                        .findActiveCallsByUserId(
                                currentUserId,
                                ACTIVE_STATUSES
                        );

        for (CallSession callSession : activeCalls) {

                boolean isCaller =
                        currentUserId.equals(
                                callSession.getCallerId()
                        );

                if (callSession.getStatus()
                        == CallStatus.RINGING) {

                /*
                * Người nhận được phép thấy cuộc gọi
                * đến trên tất cả thiết bị.
                */
                if (!isCaller
                        && LocalDateTime.now().isBefore(
                                callSession.getRingExpiresAt()
                        )) {

                        return toResponseDTO(
                                callSession
                        );
                }

                /*
                * Người gọi chỉ thấy cuộc gọi đi
                * trên thiết bị đã thực hiện.
                */
                if (isCaller
                        && Objects.equals(
                                socketSessionId,
                                callSession.getCallerSocketSessionId()
                        )
                        && LocalDateTime.now().isBefore(
                                callSession.getRingExpiresAt()
                        )) {

                        return toResponseDTO(
                                callSession
                        );
                }
                }

                if (callSession.getStatus()
                        == CallStatus.ACCEPTED) {

                String expectedSessionId =
                        isCaller
                                ? callSession.getCallerSocketSessionId()
                                : callSession.getReceiverSocketSessionId();

                if (Objects.equals(
                        socketSessionId,
                        expectedSessionId
                )) {

                        return toResponseDTO(
                                callSession
                        );
                }
                }
        }

        return null;
        }


        private void afterCommit(
                Runnable action
        ) {
        if (!TransactionSynchronizationManager
                .isSynchronizationActive()) {

                action.run();

                return;
        }

        TransactionSynchronizationManager
                .registerSynchronization(
                        new TransactionSynchronization() {

                                @Override
                                public void afterCommit() {
                                action.run();
                                }
                        }
                );
        }


        private void assertCallerSocketSession(
                CallSession callSession,
                Long currentUserId,
                String socketSessionId
        ) {
        assertCaller(
                callSession,
                currentUserId
        );

        if (socketSessionId == null
                || !Objects.equals(
                        socketSessionId,
                        callSession.getCallerSocketSessionId()
                )) {

                throw new CallForbiddenException(
                        "Cuộc gọi được thực hiện trên thiết bị khác"
                );
        }
        }


    private void assertParticipantSocketSession(
            CallSession callSession,
            Long currentUserId,
            String socketSessionId
    ) {
        assertParticipant(callSession, currentUserId);

        String expectedSessionId = currentUserId.equals(callSession.getCallerId())
                ? callSession.getCallerSocketSessionId()
                : callSession.getReceiverSocketSessionId();

        if (socketSessionId == null
                || !socketSessionId.equals(expectedSessionId)) {
            throw new CallForbiddenException(
                    "Thiết bị không tham gia cuộc gọi này"
            );
        }
    }

    @Transactional
    public void handleDisconnectedSession(
            Long userId,
            String socketSessionId
    ) {
        for (CallSession active : callSessionRepository
                .findActiveCallsByUserId(userId, ACTIVE_STATUSES)) {
            CallSession call = getCallForUpdateOrThrow(active.getCallSessionId());
            // Refresh after locking: the entity may already be managed.
            entityManager.refresh(call, jakarta.persistence.LockModeType.PESSIMISTIC_WRITE);

            boolean caller = userId.equals(call.getCallerId())
                    && Objects.equals(socketSessionId, call.getCallerSocketSessionId());
            boolean receiver = userId.equals(call.getReceiverId())
                    && Objects.equals(socketSessionId, call.getReceiverSocketSessionId());

            if (caller && call.getStatus() == CallStatus.RINGING) {
                cancelCall(call.getCallSessionId(), userId, socketSessionId);
            } else if ((caller || receiver) && call.getStatus() == CallStatus.ACCEPTED) {
                endCall(call.getCallSessionId(), userId, socketSessionId);
            }
        }
    }
}
