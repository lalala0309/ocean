package com.auth_service.security.userdetails;

import java.util.Collection;
import java.util.List;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import com.auth_service.entity.AuthUser;

import lombok.Getter;

@Getter
public class CustomUserDetails implements UserDetails {

    private final AuthUser user;

    public CustomUserDetails(AuthUser user) {
        this.user = user;
    }

    /*
     * ROLE của user
     * Dùng để kiểm tra phân quyền như: hasRole(), hasAuthority()
     */
    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(
                new SimpleGrantedAuthority("ROLE_" + user.getRole().getName()));
    }

    /*
     * Mật khẩu của user
     * Spring Security dùng để so sánh khi đăng nhập
     */
    @Override
    public String getPassword() {
        return user.getPasswordHash();
    }

    /**
     * Tên đăng nhập USERNAME
     * Dùng email để đăng nhập
     */
    @Override
    public String getUsername() {
        return user.getEmail();
    }

    /**
     * Kiểm tra tài khoản có hết hạn chưa
     * true = còn dùng bình thường
     * false = tài khoản hết hạn, không cho đăng nhập
     */
    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    /**
     * Kiểm tra tài khoản có bị khóa không
     * true = chưa bị khóa, được đăng nhập
     * false = bị khóa, không cho đăng nhập
     */
    @Override
    public boolean isAccountNonLocked() {
        return true;
    }

    /**
     * Kiểm tra mật khẩu có hết hạn chưa
     * true = mật khẩu còn hiệu lực
     * false = bắt buộc đổi mật khẩu
     */
    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    /**
     * Kiểm tra user có được kích hoạt không
     * ACTIVE = cho phép đăng nhập
     * INACTIVE / BANNED = không cho đăng nhập
     */
    @Override
    public boolean isEnabled() {
        return "ACTIVE".equals(user.getStatus());
    }
}
