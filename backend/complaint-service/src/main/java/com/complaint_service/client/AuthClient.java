package com.complaint_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.GetMapping;

import com.complaint_service.dto.UserInfoResponse;
import com.complaint_service.dto.UpdateAccountStatusRequest;

@FeignClient(
        name = "auth-service",
        url = "${auth-service.url:http://localhost:8081}")
public interface AuthClient {

    @PutMapping("/api/auth/admin/users/{authId}/status")
    void updateAccountStatus(
            @PathVariable Long authId,
            @RequestBody UpdateAccountStatusRequest request);

    @GetMapping("/api/users/internal/{authId}")
    UserInfoResponse getUserInfoById(
            @PathVariable Long authId);
}