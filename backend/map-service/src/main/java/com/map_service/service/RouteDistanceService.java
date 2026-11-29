package com.map_service.service;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Executor;
import java.util.concurrent.RejectedExecutionException;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.map_service.client.GoongDistanceClient;
import com.map_service.dto.RouteDistanceRequestDTO;
import com.map_service.dto.RouteDistanceRequestDTO.OriginDTO;
import com.map_service.dto.RouteDistanceResponseDTO;

import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
public class RouteDistanceService {

    private final GoongDistanceClient goongDistanceClient;

    private final Executor routeDistanceExecutor;

    private final int batchSize;

    private final boolean parallelEnabled;

    // =========================================================
    // CONSTRUCTOR
    // =========================================================

    public RouteDistanceService(

            GoongDistanceClient goongDistanceClient,

            @Qualifier("routeDistanceExecutor")
            Executor routeDistanceExecutor,

            @Value("${goong.distance.batch-size:10}")
            int batchSize,

            @Value("${app.map.route-executor.parallel-enabled:true}")
            boolean parallelEnabled

    ) {

        this.goongDistanceClient =
                goongDistanceClient;

        this.routeDistanceExecutor =
                routeDistanceExecutor;

        this.batchSize = Math.max(
                1,
                Math.min(batchSize, 10)
        );

        this.parallelEnabled =
                parallelEnabled;
    }

    // =========================================================
    // TÍNH KHOẢNG CÁCH ĐƯỜNG ĐI
    // =========================================================

    public List<RouteDistanceResponseDTO> calculate(
            RouteDistanceRequestDTO request
    ) {

        validateRequest(request);

        if (
                request.origins() == null
                || request.origins().isEmpty()
        ) {

            return List.of();
        }

        List<OriginDTO> origins =
                request.origins();

        List<List<OriginDTO>> batches =
                createBatches(origins);

        // Nếu chỉ có một batch hoặc tắt xử lý song song,
        // sử dụng phương thức xử lý tuần tự.

        if (
                !parallelEnabled
                || batches.size() <= 1
        ) {

            return calculateSequentially(
                    batches,
                    request.destinationLatitude(),
                    request.destinationLongitude()
            );
        }

        return calculateInParallel(
                batches,
                request.destinationLatitude(),
                request.destinationLongitude()
        );
    }

    // =========================================================
    // KIỂM TRA REQUEST
    // =========================================================

    private void validateRequest(
            RouteDistanceRequestDTO request
    ) {

        if (request == null) {

            throw new IllegalArgumentException(
                    "Thiếu dữ liệu tính khoảng cách"
            );
        }

        validateCoordinates(
                request.destinationLatitude(),
                request.destinationLongitude()
        );

        if (
                request.origins() == null
                || request.origins().isEmpty()
        ) {

            return;
        }

        if (request.origins().size() > 50) {

            throw new IllegalArgumentException(
                    "Mỗi request tối đa 50 nhà cung cấp"
            );
        }

        Set<Long> providerIds =
                new HashSet<>();

        for (OriginDTO origin : request.origins()) {

            if (
                    origin == null
                    || origin.providerId() == null
                    || origin.providerId() <= 0
            ) {

                throw new IllegalArgumentException(
                        "Provider ID không hợp lệ"
                );
            }

            if (!providerIds.add(origin.providerId())) {

                throw new IllegalArgumentException(
                        "Provider ID bị trùng"
                );
            }

            validateCoordinates(
                    origin.latitude(),
                    origin.longitude()
            );
        }
    }

    // =========================================================
    // CHIA DANH SÁCH PROVIDER THÀNH CÁC BATCH
    // =========================================================

    private List<List<OriginDTO>> createBatches(
            List<OriginDTO> origins
    ) {

        List<List<OriginDTO>> batches =
                new ArrayList<>();

        for (
                int start = 0;
                start < origins.size();
                start += batchSize
        ) {

            int end = Math.min(
                    start + batchSize,
                    origins.size()
            );

            List<OriginDTO> batch =
                    List.copyOf(
                            origins.subList(
                                    start,
                                    end
                            )
                    );

            batches.add(batch);
        }

        return batches;
    }

    // =========================================================
    // XỬ LÝ TUẦN TỰ
    // GIỮ TƯƠNG THÍCH VỚI LUỒNG CŨ
    // =========================================================

    private List<RouteDistanceResponseDTO>
    calculateSequentially(

            List<List<OriginDTO>> batches,

            Double destinationLatitude,

            Double destinationLongitude

    ) {

        List<RouteDistanceResponseDTO> results =
                new ArrayList<>();

        for (List<OriginDTO> batch : batches) {

            if (!parallelEnabled) {

                results.addAll(

                        calculateBatch(
                                batch,
                                destinationLatitude,
                                destinationLongitude
                        )
                );

            } else {

                results.addAll(

                        submitBatch(
                                batch,
                                destinationLatitude,
                                destinationLongitude
                        ).join()
                );
            }
        }

        return results;
    }

    // =========================================================
    // XỬ LÝ SONG SONG CÓ GIỚI HẠN THREAD POOL
    // =========================================================

    private List<RouteDistanceResponseDTO>
    calculateInParallel(

            List<List<OriginDTO>> batches,

            Double destinationLatitude,

            Double destinationLongitude

    ) {

        List<CompletableFuture<List<RouteDistanceResponseDTO>>>
                futures = new ArrayList<>();

        for (List<OriginDTO> batch : batches) {

            CompletableFuture<List<RouteDistanceResponseDTO>>
                    future = submitBatch(

                            batch,

                            destinationLatitude,

                            destinationLongitude
                    );

            futures.add(future);
        }

        // Ghép kết quả theo thứ tự batch ban đầu,
        // không phụ thuộc batch nào hoàn thành trước.

        List<RouteDistanceResponseDTO> results =
                new ArrayList<>();

        for (
                CompletableFuture<List<RouteDistanceResponseDTO>>
                        future : futures
        ) {

            results.addAll(
                    future.join()
            );
        }

        return results;
    }

    // =========================================================
    // GỬI BATCH VÀO THREAD POOL
    // =========================================================

    private CompletableFuture<List<RouteDistanceResponseDTO>>
    submitBatch(

            List<OriginDTO> batch,

            Double destinationLatitude,

            Double destinationLongitude

    ) {

        try {

            return CompletableFuture

                    .supplyAsync(

                            () -> calculateBatch(

                                    batch,

                                    destinationLatitude,

                                    destinationLongitude
                            ),

                            routeDistanceExecutor
                    )

                    .exceptionally(exception -> {

                        log.warn(
                                "Không thể hoàn thành batch "
                                        + "tính khoảng cách, size={}",
                                batch.size()
                        );

                        return createUnavailableResults(
                                batch
                        );
                    });

        } catch (RejectedExecutionException exception) {

            // Thread Pool đang quá tải.
            //
            // Không thực hiện request Goong trực tiếp
            // trên request thread vì sẽ vượt giới hạn
            // xử lý song song đã cấu hình.
            //
            // Giữ nguyên provider nhưng khoảng cách
            // đường đi sẽ là null.

            log.warn(
                    "Route distance executor quá tải, batchSize={}",
                    batch.size()
            );

            return CompletableFuture.completedFuture(
                    createUnavailableResults(batch)
            );
        }
    }

    // =========================================================
    // TÍNH KHOẢNG CÁCH CHO MỘT BATCH
    // =========================================================

    private List<RouteDistanceResponseDTO> calculateBatch(

            List<OriginDTO> batch,

            Double destinationLatitude,

            Double destinationLongitude

    ) {

        List<Long> distances;

        try {

            distances =
                    goongDistanceClient.getDistances(

                            batch,

                            destinationLatitude,

                            destinationLongitude
                    );

            if (
                    distances == null
                    || distances.size() != batch.size()
            ) {

                throw new IllegalStateException(
                        "Kết quả Distance Matrix thiếu phần tử"
                );
            }

        } catch (Exception exception) {

            log.warn(
                    "Không tính được khoảng cách đường đi, "
                            + "batchSize={}, errorType={}",
                    batch.size(),
                    exception.getClass().getSimpleName()
            );

            return createUnavailableResults(batch);
        }

        List<RouteDistanceResponseDTO> results =
                new ArrayList<>(batch.size());

        for (int i = 0; i < batch.size(); i++) {

            OriginDTO origin =
                    batch.get(i);

            Long distanceMeters =
                    distances.get(i);

            results.add(

                    new RouteDistanceResponseDTO(

                            origin.providerId(),

                            distanceMeters,

                            null
                    )
            );
        }

        return results;
    }

    // =========================================================
    // KẾT QUẢ KHI KHÔNG TÍNH ĐƯỢC KHOẢNG CÁCH
    // =========================================================

    private List<RouteDistanceResponseDTO>
    createUnavailableResults(
            List<OriginDTO> batch
    ) {

        List<RouteDistanceResponseDTO> results =
                new ArrayList<>(batch.size());

        for (OriginDTO origin : batch) {

            results.add(

                    new RouteDistanceResponseDTO(

                            origin.providerId(),

                            null,

                            null
                    )
            );
        }

        return results;
    }

    // =========================================================
    // KIỂM TRA TỌA ĐỘ
    // =========================================================

    private void validateCoordinates(

            Double latitude,

            Double longitude

    ) {

        if (
                latitude == null
                || longitude == null
                || !Double.isFinite(latitude)
                || !Double.isFinite(longitude)
                || latitude < -90
                || latitude > 90
                || longitude < -180
                || longitude > 180
        ) {

            throw new IllegalArgumentException(
                    "Tọa độ không hợp lệ"
            );
        }
    }
}