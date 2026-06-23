package com.provider_service.service;

import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.scheduling.annotation.Async;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class EmailService {

    private final JavaMailSender mailSender;

    /*
     Hàm sendApprovedEmail() trong EmailService đã được đánh dấu @Async.
     Vì vậy khi gọi hàm này, Spring sẽ tự chạy việc gửi email ở một thread nền.
     API duyệt hồ sơ không cần chờ gửi email xong mới trả kết quả về frontend.
      */
 
    @Async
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


    /*
    * Gửi email thông báo từ chối hồ sơ.
    *
    * Hàm sendRejectedEmail() đã chạy bất đồng bộ bằng @Async,
    * nên API có thể trả kết quả từ chối ngay sau khi cập nhật trạng thái trong database.
    *
    * Nếu gửi email thất bại, lỗi sẽ được xử lý bên trong EmailService
    * và không làm rollback việc từ chối hồ sơ.
    */
    @Async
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