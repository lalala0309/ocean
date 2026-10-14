package com.payment_service.payout;

import com.payment_service.dto.PayoutRequestDTO;
import com.payment_service.dto.PayoutResultDTO;

public interface PayoutGateway {

    PayoutResultDTO submit(
            PayoutRequestDTO requestDTO
    );
}