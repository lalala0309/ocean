package com.chat_service.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.chat_service.dto.message.MessageResponse;
import com.chat_service.service.MessageSearchService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/chat")
@RequiredArgsConstructor
public class MessageSearchController {

    private final MessageSearchService messageSearchService;

    @GetMapping("/rooms/{roomId}/messages/search")
    public ResponseEntity<List<MessageResponse>> searchMessages(
            @PathVariable Long roomId,
            @RequestParam Long userId,
            @RequestParam String keyword) {

        return ResponseEntity.ok(
                messageSearchService.searchMessages(roomId, userId, keyword));
    }
}
