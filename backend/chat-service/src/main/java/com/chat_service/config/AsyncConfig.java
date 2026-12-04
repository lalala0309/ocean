package com.chat_service.config;

import java.util.concurrent.Executor;
import java.util.concurrent.ThreadPoolExecutor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;

@Configuration
public class AsyncConfig {

    @Value("${chat.performance.executor.core-pool-size}")
    private int corePoolSize;

    @Value("${chat.performance.executor.max-pool-size}")
    private int maxPoolSize;

    @Value("${chat.performance.executor.queue-capacity}")
    private int queueCapacity;

    @Value("${chat.performance.executor.keep-alive-seconds}")
    private int keepAliveSeconds;

    @Bean(name = "chatFeignExecutor")
    public Executor chatFeignExecutor() {

        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();

        executor.setCorePoolSize(corePoolSize);

        executor.setMaxPoolSize(maxPoolSize);

        executor.setQueueCapacity(queueCapacity);

        executor.setKeepAliveSeconds(keepAliveSeconds);

        executor.setThreadNamePrefix("chat-feign-");

        executor.setRejectedExecutionHandler(
                new ThreadPoolExecutor.AbortPolicy());

        executor.setWaitForTasksToCompleteOnShutdown(true);

        executor.setAwaitTerminationSeconds(15);

        executor.initialize();

        return executor;
    }
}
