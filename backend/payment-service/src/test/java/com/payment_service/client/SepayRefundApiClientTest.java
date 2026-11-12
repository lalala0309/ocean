
package com.payment_service.client;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class SepayRefundApiClientTest {

    @Autowired
    private SepayRefundApiClient sepayClient;

    @Test
    void findOriginalTransactions() {

        var booking21 = sepayClient.findOriginalTransaction(
                "OCEAN-EEE64B3E",
                new BigDecimal("2000000")
        );

        assertEquals(
                "430800e7-d11e-11f1-8f53-a6006ab65aca",
                booking21.transactionId()
        );

        var booking22 = sepayClient.findOriginalTransaction(
                "OCEAN-C720AF30",
                new BigDecimal("2000000")
        );

        assertEquals(
                "a8f5a39f-d12a-11f1-8f53-a6006ab65aca",
                booking22.transactionId()
        );

        System.out.println("================================");
        System.out.println("SEPAY ORIGINAL TRANSACTION PASS");
        System.out.println("Booking 21: " + booking21.transactionId());
        System.out.println("Booking 22: " + booking22.transactionId());
        System.out.println("================================");
    }
}
