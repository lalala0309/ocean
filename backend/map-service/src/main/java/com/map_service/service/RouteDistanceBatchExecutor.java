package com.map_service.service;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Executor;
import java.util.concurrent.RejectedExecutionException;
import java.util.function.Function;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Component;

@Component
public class RouteDistanceBatchExecutor {

    private final Executor executor;

    public RouteDistanceBatchExecutor(

            @Qualifier("routeDistanceExecutor")
            Executor executor

    ) {

        this.executor = executor;
    }

    // =========================================================
    // XỬ LÝ CÁC BATCH SONG SONG
    // =========================================================

    public <T, R> List<R> execute(

            List<List<T>> batches,

            Function<List<T>, List<R>> batchHandler

    ) {

        if (batches == null || batches.isEmpty()) {

            return List.of();
        }

        List<CompletableFuture<List<R>>> futures =
                new ArrayList<>();

        for (List<T> batch : batches) {

            try {

                CompletableFuture<List<R>> future =
                        CompletableFuture.supplyAsync(

                                () -> batchHandler.apply(batch),

                                executor
                        );

                futures.add(future);

            } catch (RejectedExecutionException exception) {

                /*
                 * Nếu hàng đợi đã đầy, đợi một tác vụ
                 * đã gửi hoàn thành rồi thử lại.
                 *
                 * Không chạy trực tiếp trên request thread
                 * để tránh vượt giới hạn request Goong.
                 */

                for (
                        CompletableFuture<List<R>> submitted
                        : futures
                ) {

                    submitted.join();
                }

                futures.add(

                        CompletableFuture.supplyAsync(

                                () -> batchHandler.apply(batch),

                                executor
                        )
                );
            }
        }

        List<R> results =
                new ArrayList<>();

        // Ghép kết quả theo đúng thứ tự batch ban đầu.

        for (
                CompletableFuture<List<R>> future
                : futures
        ) {

            results.addAll(
                    future.join()
            );
        }

        return results;
    }
}