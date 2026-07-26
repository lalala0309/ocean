package com.payment_service.util;

import org.springframework.stereotype.Component;

import java.security.SecureRandom;

@Component
public class PaymentCodeGenerator {

    private static final String PREFIX = "OCEAN-";

    private static final String CHARACTERS =
            "0123456789ABCDEF";

    private static final int CODE_LENGTH = 8;

    private final SecureRandom secureRandom =
            new SecureRandom();

    public String generate() {

        StringBuilder builder =
                new StringBuilder(PREFIX);

        for (int i = 0; i < CODE_LENGTH; i++) {

            int index =
                    secureRandom.nextInt(
                            CHARACTERS.length()
                    );

            builder.append(
                    CHARACTERS.charAt(index)
            );

        }

        return builder.toString();

    }

}