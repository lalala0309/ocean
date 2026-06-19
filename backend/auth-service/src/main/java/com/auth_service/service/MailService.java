package com.auth_service.service;

import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class MailService {

    private final JavaMailSender mailSender;

    public void sendOtpEmail(String toEmail, String otp) {

        SimpleMailMessage message = new SimpleMailMessage();

        message.setTo(toEmail);
        message.setSubject("Mã OTP đặt lại mật khẩu");

        message.setText(
                "Ocean xin chào,\n\n"
                + "Mã OTP đặt lại mật khẩu của bạn là: "
                + otp
                + "\n\nMã có hiệu lực trong 5 phút."
                + "\n\nVui lòng không chia sẻ mã này cho bất kỳ ai.");

        mailSender.send(message);
    }
}