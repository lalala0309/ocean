package com.complaint_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;

import com.complaint_service.dto.UpdateAccountStatusRequest;
import com.complaint_service.dto.UserInfoResponse;

@FeignClient(name = "AUTH-SERVICE", contextId = "complaintAuthClient")
public interface AuthClient {

    @PutMapping("/api/auth/admin/users/{authId}/status")
    void updateAccountStatus(
            @PathVariable("authId") Long authId,
            @RequestBody UpdateAccountStatusRequest request);

    @GetMapping("/api/users/internal/{authId}")
    UserInfoResponse getUserInfoById(
            @PathVariable("authId") Long authId);
}
