package com.service_service.client;

import java.util.List;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@FeignClient(name = "AUTH-SERVICE")
public interface AuthClient {

    @GetMapping("/api/auth/internal/admin/users/basic")
    List<BasicUserInfo> getBasicUsers(
            @RequestParam("ids") List<Long> ids);

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    class BasicUserInfo {

        private Long authId;

        private String fullName;

        private String avatarUrl;
    }
}
