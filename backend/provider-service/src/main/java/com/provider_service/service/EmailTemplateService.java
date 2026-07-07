package com.provider_service.service;

import org.springframework.stereotype.Service;

@Service
public class EmailTemplateService {

    public String registrationReceived(
            String fullName,
            String shopName,
            String providerType,
            String shopPhone
    ) {
        return baseTemplate(
                "Ocean đã nhận hồ sơ của bạn",
                "Hồ sơ đăng ký nhà cung cấp của bạn đã được ghi nhận thành công trên hệ thống.",
                """
                <tr>
                    <td style="padding: 12px 0; border-bottom: 1px solid #CBD9E6; color: #587C8D; font-weight: 500;">Họ tên</td>
                    <td style="padding: 12px 0; border-bottom: 1px solid #CBD9E6; color: #2F416D; font-weight: 600; text-align: right;">%s</td>
                </tr>
                <tr>
                    <td style="padding: 12px 0; border-bottom: 1px solid #CBD9E6; color: #587C8D; font-weight: 500;">Tên thương hiệu</td>
                    <td style="padding: 12px 0; border-bottom: 1px solid #CBD9E6; color: #2F416D; font-weight: 600; text-align: right;">%s</td>
                </tr>
                <tr>
                    <td style="padding: 12px 0; border-bottom: 1px solid #CBD9E6; color: #587C8D; font-weight: 500;">Hình thức</td>
                    <td style="padding: 12px 0; border-bottom: 1px solid #CBD9E6; color: #2F416D; font-weight: 600; text-align: right;">%s</td>
                </tr>
                <tr>
                    <td style="padding: 12px 0; border-bottom: 1px solid #CBD9E6; color: #587C8D; font-weight: 500;">Số điện thoại cơ sở</td>
                    <td style="padding: 12px 0; border-bottom: 1px solid #CBD9E6; color: #2F416D; font-weight: 600; text-align: right;">%s</td>
                </tr>
                <tr>
                    <td style="padding: 12px 0; color: #587C8D; font-weight: 500;">Trạng thái</td>
                    <td style="padding: 12px 0; text-align: right;">
                        <span style="background-color: #F5EFEB; color: #d97706; font-weight: 700; padding: 4px 12px; border-radius: 20px; font-size: 13px; display: inline-block;">
                            Đang chờ xét duyệt
                        </span>
                    </td>
                </tr>
                """.formatted(fullName, shopName, displayProviderType(providerType), shopPhone),
                "Hồ sơ của bạn sẽ được quản trị viên Ocean kiểm tra kỹ lưỡng. Kết quả xét duyệt chính thức sẽ được gửi trực tiếp qua email này trong thời gian sớm nhất."
        );
    }

    public String approved(String fullName) {
        return baseTemplate(
                "Hồ sơ đã được phê duyệt",
                "Chúc mừng! Hồ sơ đăng ký nhà cung cấp của bạn đã vượt qua vòng kiểm duyệt.",
                """
                <tr>
                    <td style="padding: 12px 0; border-bottom: 1px solid #CBD9E6; color: #587C8D; font-weight: 500;">Họ tên nhà cung cấp</td>
                    <td style="padding: 12px 0; border-bottom: 1px solid #CBD9E6; color: #2F416D; font-weight: 600; text-align: right;">%s</td>
                </tr>
                <tr>
                    <td style="padding: 12px 0; color: #587C8D; font-weight: 500;">Trạng thái</td>
                    <td style="padding: 12px 0; text-align: right;">
                        <span style="background-color: #e6f4ea; color: #059669; font-weight: 700; padding: 4px 12px; border-radius: 20px; font-size: 13px; display: inline-block;">
                            Đã phê duyệt
                        </span>
                    </td>
                </tr>
                """.formatted(fullName),
                "Tài khoản chủ sở hữu (Provider) của bạn đã được kích hoạt thành công. Ngay bây giờ, bạn có thể đăng nhập vào hệ thống Ocean bằng email và mật khẩu mà bạn đã đăng ký để thiết lập gian hàng."
        );
    }

    public String rejected(String fullName, String reason) {
        return baseTemplate(
                "Hồ sơ chưa được phê duyệt",
                "Rất tiếc, hồ sơ đăng ký nhà cung cấp của bạn chưa đáp ứng đủ điều kiện của hệ thống.",
                """
                <tr>
                    <td style="padding: 12px 0; border-bottom: 1px solid #CBD9E6; color: #587C8D; font-weight: 500;">Họ tên người đăng ký</td>
                    <td style="padding: 12px 0; border-bottom: 1px solid #CBD9E6; color: #2F416D; font-weight: 600; text-align: right;">%s</td>
                </tr>
                <tr>
                    <td style="padding: 12px 0; border-bottom: 1px solid #CBD9E6; color: #587C8D; font-weight: 500;">Trạng thái</td>
                    <td style="padding: 12px 0; border-bottom: 1px solid #CBD9E6; text-align: right;">
                        <span style="background-color: #fce8e6; color: #dc2626; font-weight: 700; padding: 4px 12px; border-radius: 20px; font-size: 13px; display: inline-block;">
                            Đã từ chối
                        </span>
                    </td>
                </tr>
                <tr>
                    <td style="padding: 12px 0; color: #587C8D; font-weight: 500;">Lý do từ chối</td>
                    <td style="padding: 12px 0; color: #dc2626; font-weight: 600; text-align: right; font-size: 13px;">%s</td>
                </tr>
                """.formatted(fullName, reason),
                "Bạn vui lòng kiểm tra lại lý do từ chối ở trên, điều chỉnh lại thông tin hoặc bổ sung các giấy tờ cần thiết để gửi lại hồ sơ đăng ký mới."
        );
    }

    private String baseTemplate(
            String title,
            String subtitle,
            String rows,
            String note
    ) {
        return """
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>%s</title>
        </head>

        <body style="margin:0;padding:0;background-color:#F5EFEB;font-family:'Inter', Arial, sans-serif;-webkit-font-smoothing:antialiased;">
            <table width="100%%" cellpadding="0" cellspacing="0" style="background-color:#F5EFEB;padding:40px 0;">
                <tr>
                    <td align="center">

                        <table width="600" cellpadding="0" cellspacing="0" style="background-color:#FFFFFF;border-radius:24px;overflow:hidden;box-shadow:0 4px 20px rgba(47,65,109,0.06);border:1px solid #CBD9E6;">

                            <!-- HEADER -->
                            <tr>
                                <td style="background-color:#2F416D;padding:18px 40px;text-align:center;">
                                    <table cellpadding="0" cellspacing="0" style="margin:0 auto;display:inline-block;">
                                        <tr>
                                            <td style="vertical-align:middle;padding-right:12px;">
                                                <img
                                                    src="https://res.cloudinary.com/kgpj8eve/image/upload/v1783087950/logo_a1gcu1.png"
                                                    alt="Ocean Logo"
                                                    style="height:58px;width:auto;display:block;border:none;outline:none;"
                                                />
                                            </td>

                                            <td style="vertical-align:middle;color:#CBD9E6;font-size:28px;font-weight:900;font-style:italic;font-family:'Inter',Arial,sans-serif;letter-spacing:-0.5px;line-height:1;">
                                                Ocean
                                            </td>
                                        </tr>
                                    </table>
                                </td>
                            </tr>

                            <!-- CONTENT BODY -->
                            <tr>
                                <td style="padding:36px 40px 30px 40px;">

                                    <!-- Tiêu đề đã làm nhỏ lại -->
                                    <h2 style="margin:0;color:#2F416D;font-size:18px;font-weight:700;line-height:1.3;">
                                        %s
                                    </h2>

                                    <p style="color:#587C8D;font-size:14px;line-height:1.6;margin:12px 0 28px;font-weight:400;">
                                        %s
                                    </p>

                                    <!-- DETAIL TABLE -->
                                    <table width="100%%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:14px;margin-bottom:28px;">
                                        %s
                                    </table>

                                    <!-- NOTE SECTION -->
                                    <p style="color:#2F416D;font-size:14px;line-height:1.6;margin:0 0 32px 0;font-weight:400;">
                                        %s
                                    </p>

                                    <!-- WARNING / SECURITY BANNER -->
                                    <div style="padding:16px 20px;background-color:#CBD9E6;border-radius:14px;color:#2F416D;font-size:12px;line-height:1.6;font-weight:500;">
                                        🔒 <b>Khuyến cáo bảo mật:</b> Đây là hệ thống thông báo tự động từ Ocean. Vui lòng không chia sẻ thông tin đăng nhập, mã OTP hoặc bản sao giấy tờ cá nhân qua email này.
                                    </div>

                                </td>
                            </tr>

                            <!-- FOOTER -->
                            <tr>
                                <td style="padding:24px 40px;text-align:center;background-color:#F5EFEB;color:#587C8D;font-size:12px;border-top:1px solid #CBD9E6;font-weight:400;">
                                    © 2026 Ocean.
                                </td>
                            </tr>

                        </table>

                    </td>
                </tr>
            </table>
        </body>
        </html>
        """.formatted(title, title, subtitle, rows, note);
    }

    private String displayProviderType(String providerType) {
        if ("INDIVIDUAL".equalsIgnoreCase(providerType)) {
            return "Cá nhân";
        }

        if ("ORGANIZATION".equalsIgnoreCase(providerType)) {
            return "Cửa tiệm / Doanh nghiệp / Tổ chức";
        }

        return providerType;
    }
}