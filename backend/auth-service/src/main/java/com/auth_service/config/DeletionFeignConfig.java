
package com.auth_service.config;

import feign.Request;
import feign.Retryer;
import org.springframework.context.annotation.Bean;

import java.util.concurrent.TimeUnit;

public class DeletionFeignConfig {

    @Bean
    public Request.Options deletionRequestOptions() {
        return new Request.Options(
                3000,
                TimeUnit.MILLISECONDS,
                5000,
                TimeUnit.MILLISECONDS,
                true
        );
    }

    @Bean
    public Retryer deletionRetryer() {
        return Retryer.NEVER_RETRY;
    }
}
