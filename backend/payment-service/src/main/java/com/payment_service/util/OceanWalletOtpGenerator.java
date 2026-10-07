package com.payment_service.util;

import java.security.SecureRandom;

import org.springframework.stereotype.Component;

@Component
public class OceanWalletOtpGenerator {

    private static final int OTP_MIN = 100000;
    private static final int OTP_RANGE = 900000;

    private final SecureRandom secureRandom = new SecureRandom();

    public String generate() {

        int otp = OTP_MIN
                + secureRandom.nextInt(
                        OTP_RANGE
                );

        return String.valueOf(otp);
    }
}