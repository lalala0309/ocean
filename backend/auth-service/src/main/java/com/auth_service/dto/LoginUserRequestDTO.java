package com.auth_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class LoginUserRequestDTO {
    private String email;
    private String password;
    private String fullName;
    // Gợi ý một là gửi lat lang, hoặc là gửi một định vị dạng location (lat, lang)
    // lúc đăng nhập cần gửi thêm vị trí chuẩn GPS (toạ độ là kinh độ và vĩ độ, viết
    // code lấy ở frontend gửi qua đây)
    // chỗ này nhớ thêm location để đăng nhập
    private Double latitude;
    private Double longitude;
}
