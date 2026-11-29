package com.map_service.config;

import java.util.concurrent.ThreadPoolExecutor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;

@Configuration
public class RouteDistanceExecutorConfig {

    @Bean(name = "routeDistanceExecutor")
    public ThreadPoolTaskExecutor routeDistanceExecutor(

            @Value("${app.map.route-executor.pool-size:2}")
            int poolSize,

            @Value("${app.map.route-executor.queue-capacity:50}")
            int queueCapacity

    ) {

        int safePoolSize = Math.max(
                1,
                Math.min(poolSize, 4)
        );

        ThreadPoolTaskExecutor executor =
                new ThreadPoolTaskExecutor();

        executor.setCorePoolSize(safePoolSize);

        executor.setMaxPoolSize(safePoolSize);

        executor.setQueueCapacity(
                Math.max(
                        1,
                        Math.min(queueCapacity, 200)
                )
        );

        executor.setThreadNamePrefix(
                "map-route-distance-"
        );

        executor.setRejectedExecutionHandler(
                new ThreadPoolExecutor.AbortPolicy()
        );

        executor.setWaitForTasksToCompleteOnShutdown(
                true
        );

        executor.setAwaitTerminationSeconds(15);

        return executor;
    }
}