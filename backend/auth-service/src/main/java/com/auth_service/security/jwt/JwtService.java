package com.auth_service.security.jwt;

import org.springframework.stereotype.Service;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

import java.util.Date;

import org.springframework.security.core.userdetails.UserDetails;

@Service
public class JwtService {

    /**
     * SECRET KEY dùng để:
     * - ký token (generate)
     * - xác thực token (verify)
     * 
     * Lưu ý:
     * - không nên để hardcode trong code thật (nên để env)
     * - key phải đủ dài (>= 256 bit cho HS256)
     */
    private final String SECRET_KEY = "my-secret-key-my-secret-key-my-secret-key";

    /**
     * TẠO JWT TOKEN
     * Input:
     * - UserDetails lấy username/email
     * Output:
     * - JWT string gửi về client
     */
    public String generateToken(UserDetails user) {

        // username = email hoặc username đăng nhập
        String username = user.getUsername();

        // thời gian hiện tại
        Date now = new Date();

        // thời gian hết hạn trong 24 giờ
        Date expiry = new Date(System.currentTimeMillis() + 86400000);

        // tạo token JWT
        return Jwts.builder()
                .subject(username) // dữ liệu chính lưu trong token
                .issuedAt(now) // thời gian tạo token
                .expiration(expiry) // thời gian hết hạn
                .signWith(Keys.hmacShaKeyFor(SECRET_KEY.getBytes())) // ký token bằng secret key
                .compact(); // hoàn tất và trả về string token
    }

    /**
     * GIẢI MÃ TOKEN LẤY USERNAME
     * Input:
     * - JWT token từ client gửi lên
     * Output:
     * - username/email đã được encode trong token
     */
    public String extractUsername(String token) {
        String extractUsername = Jwts.parser()
                .verifyWith(Keys.hmacShaKeyFor(SECRET_KEY.getBytes())) // kiểm tra chữ ký
                .build()
                .parseSignedClaims(token) // decode token
                .getPayload() // lấy dữ liệu trong payload
                .getSubject(); // lấy username
        return extractUsername;
    }
}