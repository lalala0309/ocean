package com.auth_service.service;

import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Service;

import com.auth_service.dto.UserResponseDTO;
import com.auth_service.entity.AuthUser;
import com.auth_service.repository.AuthUserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class UserService {
    private final AuthUserRepository authUserRepository;

    public List<UserResponseDTO> getAllUsers() {
        List<AuthUser> users = authUserRepository.findAll();
        List<UserResponseDTO> listUserResponse = new ArrayList<>();
        for (AuthUser user : users) {
            UserResponseDTO userResponseDTO = UserResponseDTO.builder()
                    .authId(user.getAuthId())
                    .fullName(user.getFullName())
                    .email(user.getEmail())
                    .avataUrl(user.getAvatarUrl())
                    .status(user.getStatus())
                    .build();
            listUserResponse.add(userResponseDTO);
        }
        return listUserResponse;
    }
}