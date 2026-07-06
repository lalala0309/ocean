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
import com.chat_service.dto.room.MyChatRoomResponse;
import com.chat_service.service.ChatRoomService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/chat/rooms")
@RequiredArgsConstructor
public class ChatRoomController {

    private final ChatRoomService chatRoomService;

    @PostMapping("/internal-store")
    public ResponseEntity<ChatRoomResponse> createOrOpenInternalStore(
            @RequestBody CreateInternalStoreRoomRequest request) {

        return ResponseEntity.ok(
                chatRoomService.createOrOpenInternalStore(request));
    }

    @PostMapping("/store-customer")
    public ResponseEntity<ChatRoomResponse> createOrOpenStoreCustomer(
            @RequestBody CreateStoreCustomerRoomRequest request) {

        return ResponseEntity.ok(
                chatRoomService.createOrOpenStoreCustomer(request));
    }

    @PostMapping("/owner-staff")
    public ResponseEntity<ChatRoomResponse> createOrOpenOwnerStaff(
            @RequestBody CreateOwnerStaffRoomRequest request) {

        return ResponseEntity.ok(
                chatRoomService.createOrOpenOwnerStaff(request));
    }

    @PostMapping("/booking-staff-customer")
    public ResponseEntity<ChatRoomResponse> createOrOpenBookingStaffCustomer(
            @RequestBody CreateBookingStaffCustomerRoomRequest request) {

        return ResponseEntity.ok(
                chatRoomService.createOrOpenBookingStaffCustomer(request));
    }

    @GetMapping("/my")
    public ResponseEntity<List<MyChatRoomResponse>> getMyRooms(
            @RequestParam Long userId) {

        return ResponseEntity.ok(chatRoomService.getMyRooms(userId));
    }
}
