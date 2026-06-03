package com.provider_service.service;

import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class EmailService {

    private final JavaMailSender mailSender;

    public void sendApprovedEmail(String toEmail, String fullName) {

        SimpleMailMessage message = new SimpleMailMessage();

        message.setTo(toEmail);
        message.setSubject("Hồ sơ đăng ký nhà cung cấp đã được duyệt");

        message.setText(
                "Xin chào " + fullName + ",\n\n"
                + "Hồ sơ đăng ký nhà cung cấp dịch vụ của bạn đã được duyệt.\n"
                + "Tài khoản chủ sở hữu của bạn đã được tạo thành công.\n"
                + "Bạn có thể đăng nhập vào hệ thống bằng email và mật khẩu đã đăng ký.\n\n"
                + "Trân trọng,\n"
                + "Ocean"
        );

        mailSender.send(message);
    }

    public void sendRejectedEmail(String toEmail, String fullName, String reason) {
        SimpleMailMessage message = new SimpleMailMessage();

        message.setTo(toEmail);
        message.setSubject("Hồ sơ đăng ký nhà cung cấp bị từ chối");
        message.setText(
                "Xin chào " + fullName + ",\n\n"
                        + "Hồ sơ đăng ký nhà cung cấp dịch vụ của bạn chưa được duyệt.\n"
                        + "Lý do: " + reason + "\n\n"
                        + "Bạn có thể kiểm tra lại thông tin và gửi hồ sơ đăng ký mới.\n\n"
                        + "Trân trọng,\n"
                        + "Ocean"
        );

        mailSender.send(message);
    }
}