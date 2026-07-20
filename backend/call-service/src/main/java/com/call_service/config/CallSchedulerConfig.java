package com.call_service.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.TaskScheduler;
import org.springframework.scheduling.concurrent.ThreadPoolTaskScheduler;

@Configuration
public class CallSchedulerConfig {

    @Bean
    public TaskScheduler callTaskScheduler() {
        ThreadPoolTaskScheduler scheduler =
                new ThreadPoolTaskScheduler();

        scheduler.setPoolSize(4);

        scheduler.setThreadNamePrefix(
                "call-timeout-"
        );

        scheduler.setWaitForTasksToCompleteOnShutdown(
                true
        );

        scheduler.setAwaitTerminationSeconds(
                10
        );

        scheduler.setErrorHandler(
                throwable ->
                        throwable.printStackTrace()
        );

        /*
         * Không gọi scheduler.initialize() tại đây.
         * Spring tự khởi tạo bean.
         */
        return scheduler;
    }
}