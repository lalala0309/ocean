package com.chat_service.controller;

import java.util.List;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.chat_service.dto.message.MessagePageResponse;
import com.chat_service.dto.message.MessageResponse;
import com.chat_service.dto.message.ReadRoomRequest;
import com.chat_service.dto.message.SendMessageRequest;
import com.chat_service.service.MessageService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/chat")
@RequiredArgsConstructor
public class MessageController {
    /** Service xử lý tin nhắn, kiểm duyệt, quyền thành viên và transaction. */
    private final MessageService messageService;

    /** Gửi tin nhắn theo ID phòng trên URL. */
    @PostMapping("/rooms/{roomId}/messages")
    public ResponseEntity<MessageResponse> sendMessage(@PathVariable Long roomId,
            @RequestBody SendMessageRequest request) {
        request.setRoomId(roomId);
        return ResponseEntity.ok(messageService.sendMessage(request));
    }

    /** API lịch sử cũ, giữ response để tương thích. */
    @GetMapping("/rooms/{roomId}/messages")
    public ResponseEntity<List<MessageResponse>> getRoomMessages(@PathVariable Long roomId,
            @RequestParam Long userId) {
        return ResponseEntity.ok(messageService.getRoomMessages(roomId, userId));
    }

    /** BE13: Service sử dụng atomic upsert để xử lý request đọc lặp. */
    @PostMapping("/rooms/{roomId}/read")
    public ResponseEntity<String> markRoomAsRead(@PathVariable Long roomId,
            @RequestBody ReadRoomRequest request) {
        messageService.markRoomAsRead(roomId, request.getUserId());
        return ResponseEntity.ok("Đã đánh dấu phòng là đã đọc");
    }

    /** Thu hồi tin nhắn; giữ nguyên kiểm tra quyền tại Service. */
    @PutMapping("/messages/{messageId}/revoke")
    public ResponseEntity<MessageResponse> revokeMessage(@PathVariable Long messageId,
            @RequestParam Long userId) {
        return ResponseEntity.ok(messageService.revokeMessage(messageId, userId));
    }

    /** API xóa hiện tại, không thay đổi nội dung response. */
    @DeleteMapping("/messages/{messageId}")
    public ResponseEntity<String> deleteMessage(@PathVariable Long messageId,
            @RequestParam Long userId) {
        messageService.deleteMessage(messageId, userId);
        return ResponseEntity.ok("Đã thu hồi tin nhắn");
    }

    /** Gửi ảnh và tùy chọn trả lời một tin nhắn. */
    @PostMapping(value = "/rooms/{roomId}/messages/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<MessageResponse> sendImageMessage(@PathVariable Long roomId,
            @RequestParam Long senderId, @RequestParam(required = false) Long replyToMessageId,
            @RequestPart("files") List<MultipartFile> files) {
        return ResponseEntity.ok(messageService.sendImageMessage(roomId, senderId, replyToMessageId, files));
    }

    /**
     * BE12/DB08: lấy trang mới nhất hoặc lịch sử trước cursor; size mặc định tại
     * Service.
     */
    @GetMapping("/rooms/{roomId}/messages/page")
    public ResponseEntity<MessagePageResponse> getRoomMessagesPage(@PathVariable Long roomId,
            @RequestParam Long userId, @RequestParam(required = false) Long beforeMessageId,
            @RequestParam(required = false) Integer size) {
        return ResponseEntity.ok(messageService.getRoomMessagesPage(roomId, userId, beforeMessageId, size));
    }
}
