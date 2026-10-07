package com.auth_service.controller.admin;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.auth_service.dto.admin.AdminBasicUserDTO;
import com.auth_service.service.admin.AuthAdminInternalService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/auth/internal/admin")
@RequiredArgsConstructor
public class AuthAdminInternalController {

    private final AuthAdminInternalService authAdminInternalService;

    @GetMapping("/users/basic")
    public ResponseEntity<List<AdminBasicUserDTO>> getBasicUsers(
            @RequestParam("ids") List<Long> ids) {
        return ResponseEntity.ok(
                authAdminInternalService
                        .getBasicUsers(ids));
    }
}
