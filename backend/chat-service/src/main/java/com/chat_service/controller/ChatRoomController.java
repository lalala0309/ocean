package com.chat_service.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.chat_service.dto.room.ChatRoomResponse;
import com.chat_service.dto.room.CreateBookingStaffCustomerRoomRequest;
import com.chat_service.dto.room.CreateInternalStoreRoomRequest;
import com.chat_service.dto.room.CreateOwnerStaffRoomRequest;
import com.chat_service.dto.room.CreateStoreCustomerRoomRequest;
import com.chat_service.dto.room.MyChatRoomPageResponse;
import com.chat_service.dto.room.MyChatRoomResponse;
import com.chat_service.service.ChatRoomService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/chat/rooms")
@RequiredArgsConstructor
public class ChatRoomController {
    /** Service quản lý phòng chat, kiểm tra nghiệp vụ và tổng hợp dữ liệu. */
    private final ChatRoomService chatRoomService;

    /** Tạo hoặc mở phòng nội bộ của cửa hàng. */
    @PostMapping("/internal-store")
    public ResponseEntity<ChatRoomResponse> createOrOpenInternalStore(
            @RequestBody CreateInternalStoreRoomRequest request) {
        return ResponseEntity.ok(chatRoomService.createOrOpenInternalStore(request));
    }

    /** Tạo hoặc mở phòng giữa cửa hàng và khách hàng. */
    @PostMapping("/store-customer")
    public ResponseEntity<ChatRoomResponse> createOrOpenStoreCustomer(
            @RequestBody CreateStoreCustomerRoomRequest request) {
        return ResponseEntity.ok(chatRoomService.createOrOpenStoreCustomer(request));
    }

    /** Tạo hoặc mở phòng giữa chủ cửa hàng và nhân viên. */
    @PostMapping("/owner-staff")
    public ResponseEntity<ChatRoomResponse> createOrOpenOwnerStaff(
            @RequestBody CreateOwnerStaffRoomRequest request) {
        return ResponseEntity.ok(chatRoomService.createOrOpenOwnerStaff(request));
    }

    /** Tạo hoặc mở phòng chat gắn với booking. */
    @PostMapping("/booking-staff-customer")
    public ResponseEntity<ChatRoomResponse> createOrOpenBookingStaffCustomer(
            @RequestBody CreateBookingStaffCustomerRoomRequest request) {
        return ResponseEntity.ok(chatRoomService.createOrOpenBookingStaffCustomer(request));
    }

    /** API cũ: giữ nguyên response danh sách để tương thích client hiện tại. */
    @GetMapping("/my")
    public ResponseEntity<List<MyChatRoomResponse>> getMyRooms(@RequestParam Long userId) {
        return ResponseEntity.ok(chatRoomService.getMyRooms(userId));
    }

    /**
     * BE12/DB07: phân trang tại DB; Service chuẩn hóa page, size và giới hạn tối
     * đa.
     */
    @GetMapping("/my/page")
    public ResponseEntity<MyChatRoomPageResponse> getMyRoomsPage(
            @RequestParam Long userId,
            @RequestParam(defaultValue = "0") Integer page,
            @RequestParam(required = false) Integer size) {
        return ResponseEntity.ok(chatRoomService.getMyRoomsPage(userId, page, size));
    }
}
