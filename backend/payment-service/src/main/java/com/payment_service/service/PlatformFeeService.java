package com.payment_service.service;

import com.payment_service.entity.PlatformSetting;
import com.payment_service.repository.PlatformSettingRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Đọc và đổi tỷ lệ phí sàn.
 * Ưu tiên giá trị admin đã lưu trong DB,
 * chưa có thì dùng giá trị mặc định trong cấu hình.
 */
@Service
@RequiredArgsConstructor
public class PlatformFeeService {

    public static final String FEE_RATE_KEY = "PLATFORM_FEE_RATE";

    private final PlatformSettingRepository repository;

    @Value("${payment.provider-payout.platform-fee-rate:0.10}")
    private BigDecimal defaultRate;

    /** Tỷ lệ đang áp dụng, từ 0 đến 1 (0.10 = 10%). */
    @Transactional(readOnly = true)
    public BigDecimal getCurrentRate() {

        return repository.findById(FEE_RATE_KEY)
                .map(s -> parse(s.getSettingValue()))
                .orElseGet(() -> validate(defaultRate));
    }

    /** Admin đổi tỷ lệ phí. Chỉ áp dụng cho đơn hoàn thành sau đó. */
    @Transactional
    public BigDecimal updateRate(BigDecimal newRate, Long adminAuthId) {

        BigDecimal rate = validate(newRate);

        PlatformSetting setting = repository.findById(FEE_RATE_KEY)
                .orElseGet(() -> PlatformSetting.builder()
                        .settingKey(FEE_RATE_KEY)
                        .build());

        setting.setSettingValue(rate.toPlainString());
        setting.setUpdatedBy(adminAuthId);
        setting.setUpdatedAt(LocalDateTime.now());

        repository.save(setting);

        return rate;
    }

    private BigDecimal parse(String value) {
        try {
            return validate(new BigDecimal(value));
        } catch (NumberFormatException e) {
            return validate(defaultRate);
        }
    }

    private BigDecimal validate(BigDecimal rate) {

        if (rate == null
                || rate.signum() < 0
                || rate.compareTo(BigDecimal.ONE) > 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Tỷ lệ phí phải nằm trong khoảng 0 đến 1 (ví dụ 0.10 = 10%)."
            );
        }

        return rate;
    }
}