package com.call_service.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.TaskScheduler;
import org.springframework.scheduling.concurrent.ThreadPoolTaskScheduler;

import lombok.extern.slf4j.Slf4j;

@Slf4j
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

        scheduler.setRemoveOnCancelPolicy(
                true
        );

        scheduler.setWaitForTasksToCompleteOnShutdown(
                true
        );

        scheduler.setAwaitTerminationSeconds(
                10
        );

        scheduler.setErrorHandler(
                throwable ->
                        log.error(
                                "Lỗi xử lý call timeout task",
                                throwable
                        )
        );

        return scheduler;
    }
}