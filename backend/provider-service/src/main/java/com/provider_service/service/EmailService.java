package com.provider_service.service;

import org.springframework.core.io.ClassPathResource;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class EmailService {

    private final JavaMailSender mailSender;
    private final EmailTemplateService emailTemplateService;

    @Async
    public void sendRegistrationReceivedEmail(
            String toEmail,
            String fullName,
            String shopName,
            String providerType,
            String shopPhone
    ) {
        sendHtmlEmail(
                toEmail,
                "Ocean đã nhận hồ sơ đăng ký nhà cung cấp",
                emailTemplateService.registrationReceived(
                        fullName,
                        shopName,
                        providerType,
                        shopPhone
                )
        );
    }

    @Async
    public void sendApprovedEmail(String toEmail, String fullName) {
        sendHtmlEmail(
                toEmail,
                "Hồ sơ đăng ký nhà cung cấp đã được duyệt",
                emailTemplateService.approved(fullName)
        );
    }

    @Async
    public void sendRejectedEmail(String toEmail, String fullName, String reason) {
        sendHtmlEmail(
                toEmail,
                "Hồ sơ đăng ký nhà cung cấp bị từ chối",
                emailTemplateService.rejected(fullName, reason)
        );
    }

    private void sendHtmlEmail(String toEmail, String subject, String htmlContent) {
        try {
            MimeMessage message = mailSender.createMimeMessage();

            MimeMessageHelper helper = new MimeMessageHelper(
                    message,
                    MimeMessageHelper.MULTIPART_MODE_RELATED,
                    "UTF-8"
            );

            helper.setTo(toEmail);
            helper.setSubject(subject);
            helper.setText(htmlContent, true);

            mailSender.send(message);

        } catch (Exception e) {
            System.out.println("Không thể gửi email: " + e.getMessage());
        }
    }
}