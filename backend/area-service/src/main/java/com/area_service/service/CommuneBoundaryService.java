
package com.area_service.service;

import com.area_service.dto.CoordinateAreaResponseDTO;
import com.area_service.entity.Commune;
import com.area_service.repository.CommuneRepository;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import lombok.RequiredArgsConstructor;

import org.locationtech.jts.geom.Coordinate;
import org.locationtech.jts.geom.Geometry;
import org.locationtech.jts.geom.GeometryFactory;
import org.locationtech.jts.geom.Point;
import org.locationtech.jts.geom.util.GeometryFixer;
import org.locationtech.jts.index.strtree.STRtree;
import org.locationtech.jts.io.geojson.GeoJsonReader;
import org.locationtech.jts.operation.valid.IsValidOp;
import org.locationtech.jts.operation.valid.TopologyValidationError;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.stream.Stream;

@Service
@RequiredArgsConstructor
public class CommuneBoundaryService {

    private final CommuneRepository communeRepository;
    private final ObjectMapper objectMapper;

    @Value("${area.boundaries.directory}")
    private String boundaryDirectory;

    private final GeometryFactory geometryFactory =
            new GeometryFactory();

    /**
     * Chi muc khong gian.
     * Chi duoc gan sau khi toan bo GeoJSON hop le.
     */
    private volatile STRtree spatialIndex;

    /**
     * Luu ma xa va hinh hoc tuong ung.
     */
    private record CommuneBoundary(
            String communeCode,
            Geometry geometry
    ) {
    }

    /**
     * Khoi tao du lieu ranh gioi khi Spring Boot san sang.
     *
     * Quy trinh:
     * 1. Doc ma xa tu MySQL.
     * 2. Doc ma xa tu toan bo GeoJSON.
     * 3. Doi chieu hai tap ma.
     * 4. Neu khop, nap va kiem tra hinh hoc.
     * 5. Tao chi muc khong gian.
     *
     * Neu co loi thi khong cong bo spatialIndex.
     */
    @EventListener(ApplicationReadyEvent.class)
    public void initialize() {

        spatialIndex = null;

        Path root = Paths.get(boundaryDirectory)
                .toAbsolutePath()
                .normalize();

        if (!Files.isDirectory(root)) {
            throw new IllegalStateException(
                    "Khong tim thay thu muc GeoJSON: " + root
            );
        }

        // =========================================
        // 1. NAP MA XA/PHUONG TU DATABASE
        // =========================================

        Map<String, Commune> communesByCode =
                new HashMap<>();

        communeRepository.findAll().forEach(commune -> {

            String code = commune.getCode();

            if (code == null || code.isBlank()) {
                throw new IllegalStateException(
                        "Database co ma xa/phuong trong"
                );
            }

            Commune previous =
                    communesByCode.putIfAbsent(code, commune);

            if (previous != null) {
                throw new IllegalStateException(
                        "Database bi trung ma xa/phuong: "
                                + code
                );
            }
        });

        if (communesByCode.isEmpty()) {
            throw new IllegalStateException(
                    "AREA-SERVICE chua co du lieu xa/phuong"
            );
        }

        System.out.println(
                "[AREA] MySQL commune count: "
                        + communesByCode.size()
        );

        // =========================================
        // 2. TIM CAC FILE GEOJSON CAP XA/PHUONG
        // =========================================

        List<Path> geojsonFiles;

        try (Stream<Path> stream = Files.walk(root)) {

            geojsonFiles = stream
                    .filter(Files::isRegularFile)
                    .filter(file ->
                            file.getFileName()
                                    .toString()
                                    .toLowerCase()
                                    .endsWith(".geojson")
                    )
                    .filter(file ->
                            file.getParent() != null
                                    && file.getParent()
                                            .getFileName()
                                            .toString()
                                            .equalsIgnoreCase("wards")
                    )
                    .sorted()
                    .toList();

        } catch (Exception exception) {

            throw new IllegalStateException(
                    "Khong the doc thu muc GeoJSON: " + root,
                    exception
            );
        }

        if (geojsonFiles.isEmpty()) {
            throw new IllegalStateException(
                    "Khong tim thay file GeoJSON xa/phuong"
            );
        }

        System.out.println(
                "[AREA] GeoJSON file count: "
                        + geojsonFiles.size()
        );

        // =========================================
        // 3. DOC MA HANH CHINH TU GEOJSON
        // =========================================

        /*
         * Chi doc ma o buoc nay.
         * Chua phan tich Polygon/MultiPolygon.
         *
         * Muc tieu: phat hien TOAN BO ma khong khop
         * truoc khi xu ly geometry.
         */
        Map<String, Path> geojsonFilesByCode =
                new LinkedHashMap<>();

        Set<String> duplicateGeojsonCodes =
                new TreeSet<>();

        for (Path file : geojsonFiles) {

            try {

                JsonNode feature = readSingleFeature(file);

                String communeCode =
                        readCommuneCode(feature, file);

                Path previous =
                        geojsonFilesByCode.putIfAbsent(
                                communeCode,
                                file
                        );

                if (previous != null) {
                    duplicateGeojsonCodes.add(communeCode);
                }

            } catch (Exception exception) {

                throw new IllegalStateException(
                        "Loi khi doc ma hanh chinh GeoJSON: "
                                + file,
                        exception
                );
            }
        }

        // =========================================
        // 4. DOI CHIEU GEOJSON VOI MYSQL
        // =========================================

        Set<String> geojsonCodes =
                new HashSet<>(geojsonFilesByCode.keySet());

        Set<String> databaseCodes =
                new HashSet<>(communesByCode.keySet());

        // Co trong GeoJSON nhung khong co trong MySQL.
        Set<String> unknownGeojsonCodes =
                new TreeSet<>(geojsonCodes);

        unknownGeojsonCodes.removeAll(databaseCodes);

        // Co trong MySQL nhung khong co trong GeoJSON.
        Set<String> missingGeojsonCodes =
                new TreeSet<>(databaseCodes);

        missingGeojsonCodes.removeAll(geojsonCodes);

        System.out.println(
                "[AREA] Unique GeoJSON codes: "
                        + geojsonCodes.size()
        );

        System.out.println(
                "[AREA] Duplicate GeoJSON codes: "
                        + duplicateGeojsonCodes.size()
        );

        System.out.println(
                "[AREA] GeoJSON codes not found in MySQL: "
                        + unknownGeojsonCodes.size()
        );

        System.out.println(
                "[AREA] MySQL codes missing in GeoJSON: "
                        + missingGeojsonCodes.size()
        );

        if (!duplicateGeojsonCodes.isEmpty()) {

            System.err.println(
                    "[AREA] Duplicate GeoJSON codes: "
                            + duplicateGeojsonCodes
            );
        }

        if (!unknownGeojsonCodes.isEmpty()) {

            System.err.println(
                    "[AREA] Unknown GeoJSON codes: "
                            + unknownGeojsonCodes
            );

            for (String code : unknownGeojsonCodes) {
                System.err.println(
                        "[AREA] Unknown code="
                                + code
                                + " | file="
                                + geojsonFilesByCode.get(code)
                );
            }
        }

        if (!missingGeojsonCodes.isEmpty()) {

            System.err.println(
                    "[AREA] MySQL codes without GeoJSON: "
                            + missingGeojsonCodes
            );
        }

        // Khong bo qua ma sai de service tiep tuc.
        if (!duplicateGeojsonCodes.isEmpty()
                || !unknownGeojsonCodes.isEmpty()
                || !missingGeojsonCodes.isEmpty()) {

            throw new IllegalStateException(
                    "GeoJSON va MySQL khong dong bo ma hanh chinh."
                            + " Duplicate GeoJSON="
                            + duplicateGeojsonCodes.size()
                            + ", Unknown GeoJSON="
                            + unknownGeojsonCodes.size()
                            + ", Missing GeoJSON="
                            + missingGeojsonCodes.size()
            );
        }

        System.out.println(
                "[AREA] Administrative codes matched successfully."
        );

        // =========================================
        // 5. NAP RANH GIOI VA TAO SPATIAL INDEX
        // =========================================

        STRtree index = new STRtree();

        GeoJsonReader geoJsonReader =
                new GeoJsonReader();

        int loadedCount = 0;
        int repairedCount = 0;

        List<String> repairedCodes =
                new ArrayList<>();

        for (Map.Entry<String, Path> entry
                : geojsonFilesByCode.entrySet()) {

            String communeCode = entry.getKey();
            Path file = entry.getValue();

            try {

                JsonNode feature =
                        readSingleFeature(file);

                JsonNode geometryNode =
                        feature.path("geometry");

                if (geometryNode.isMissingNode()
                        || geometryNode.isNull()) {

                    throw new IllegalStateException(
                            "GeoJSON thieu geometry"
                    );
                }

                Geometry geometry =
                        geoJsonReader.read(
                                geometryNode.toString()
                        );

                // =================================
                // 5.1. KIEM TRA GEOMETRY
                // =================================

                if (geometry == null
                        || geometry.isEmpty()) {

                    throw new IllegalStateException(
                            "Geometry rong hoac khong ton tai"
                    );
                }

                if (geometry.getDimension() != 2) {

                    throw new IllegalStateException(
                            "Geometry khong phai du lieu vung"
                    );
                }

                if (!isPolygonal(geometry)) {

                    throw new IllegalStateException(
                            "Geometry khong phai Polygon/MultiPolygon: "
                                    + geometry.getGeometryType()
                    );
                }

                // =================================
                // 5.2. KIEM TRA VA SUA TOPOLOGY
                // =================================

                IsValidOp validOp =
                        new IsValidOp(geometry);

                TopologyValidationError validationError =
                        validOp.getValidationError();

                if (validationError != null) {

                    System.err.println(
                            "[AREA] Invalid polygon"
                                    + " | communeCode="
                                    + communeCode
                                    + " | reason="
                                    + validationError.getMessage()
                                    + " | coordinate="
                                    + validationError.getCoordinate()
                    );

                    // Chi sua trong bo nho.
                    // Khong ghi de file GeoJSON goc.
                    Geometry repaired =
                            GeometryFixer.fix(geometry);

                    if (repaired == null
                            || repaired.isEmpty()
                            || repaired.getDimension() != 2
                            || !repaired.isValid()
                            || !isPolygonal(repaired)) {

                        throw new IllegalStateException(
                                "Khong the sua polygon hop le"
                        );
                    }

                    double originalArea =
                            geometry.getArea();

                    double repairedArea =
                            repaired.getArea();

                    if (!Double.isFinite(originalArea)
                            || !Double.isFinite(repairedArea)
                            || originalArea <= 0
                            || repairedArea <= 0) {

                        throw new IllegalStateException(
                                "Dien tich polygon khong hop le"
                        );
                    }

                    /*
                     * Kiem tra SO BO muc thay doi tong
                     * dien tich, khong phai do lech ranh
                     * gioi thuc te.
                     */
                    double areaChangeRatio =
                            Math.abs(
                                    repairedArea - originalArea
                            ) / originalArea;

                    if (!Double.isFinite(areaChangeRatio)
                            || areaChangeRatio > 0.001) {

                        throw new IllegalStateException(
                                "Polygon thay doi dien tich vuot nguong"
                                        + " | areaChangeRatio="
                                        + areaChangeRatio
                        );
                    }

                    System.out.println(
                            "[AREA] Polygon repaired"
                                    + " | communeCode="
                                    + communeCode
                                    + " | areaChangeRatio="
                                    + areaChangeRatio
                    );

                    geometry = repaired;

                    repairedCount++;
                    repairedCodes.add(communeCode);
                }

                // =================================
                // 5.3. KIEM TRA TOA DO WGS84
                // =================================

                var bounds =
                        geometry.getEnvelopeInternal();

                if (bounds.getMinX() < -180
                        || bounds.getMaxX() > 180
                        || bounds.getMinY() < -90
                        || bounds.getMaxY() > 90) {

                    throw new IllegalStateException(
                            "Toa do vuot pham vi WGS84"
                    );
                }

                // =================================
                // 5.4. THEM VAO CHI MUC KHONG GIAN
                // =================================

                CommuneBoundary boundary =
                        new CommuneBoundary(
                                communeCode,
                                geometry
                        );

                index.insert(
                        geometry.getEnvelopeInternal(),
                        boundary
                );

                loadedCount++;

            } catch (Exception exception) {

                throw new IllegalStateException(
                        "Loi khi nap geometry"
                                + " | communeCode="
                                + communeCode
                                + " | file="
                                + file,
                        exception
                );
            }
        }

        // =========================================
        // 6. HOAN TAT NAP DU LIEU
        // =========================================

        if (loadedCount != geojsonCodes.size()) {

            throw new IllegalStateException(
                    "So geometry da nap khong khop so ma xa"
                            + " | loaded="
                            + loadedCount
                            + " | expected="
                            + geojsonCodes.size()
            );
        }

        index.build();

        // Chi cong bo index khi tat ca buoc thanh cong.
        this.spatialIndex = index;

        System.out.println(
                "[AREA-SERVICE] Loaded "
                        + loadedCount
                        + " commune boundaries successfully."
        );

        System.out.println(
                "[AREA] Repaired polygon count: "
                        + repairedCount
        );

        System.out.println(
                "[AREA] Repaired commune codes: "
                        + repairedCodes
        );
    }

    // =========================================
    // 7. DOC FEATURE TU GEOJSON
    // =========================================

    /**
     * Bo du lieu hien tai luu dung mot Feature
     * trong moi file FeatureCollection.
     */
    private JsonNode readSingleFeature(Path file) {

        try {

            JsonNode document =
                    objectMapper.readTree(file.toFile());

            if (!"FeatureCollection".equals(
                    document.path("type").asText())) {

                throw new IllegalStateException(
                        "File khong phai FeatureCollection: "
                                + file
                );
            }

            JsonNode features =
                    document.path("features");

            if (!features.isArray()
                    || features.size() != 1) {

                throw new IllegalStateException(
                        "File phai co dung mot Feature: "
                                + file
                );
            }

            JsonNode feature = features.get(0);

            if (!"Feature".equals(
                    feature.path("type").asText())) {

                throw new IllegalStateException(
                        "Du lieu khong phai GeoJSON Feature: "
                                + file
                );
            }

            return feature;

        } catch (Exception exception) {

            throw new IllegalStateException(
                    "Khong the doc GeoJSON: " + file,
                    exception
            );
        }
    }

    // =========================================
    // 8. DOC MA XA/PHUONG
    // =========================================

    private String readCommuneCode(
            JsonNode feature,
            Path file
    ) {

        String communeCode = feature
                .path("properties")
                .path("code")
                .asText("")
                .trim();

        if (communeCode.isBlank()) {
            throw new IllegalStateException(
                    "GeoJSON thieu communeCode: " + file
            );
        }

        // Giu nguyen ma String, ke ca so 0 dau.
        String featureId = feature
                .path("id")
                .asText("")
                .trim();

        if (!featureId.isBlank()
                && !featureId.equals(communeCode)) {

            throw new IllegalStateException(
                    "Feature.id khong khop properties.code"
                            + " | file="
                            + file
            );
        }

        return communeCode;
    }

    // =========================================
    // 9. KIEM TRA LOAI GEOMETRY
    // =========================================

    private boolean isPolygonal(Geometry geometry) {

        return "Polygon".equals(
                geometry.getGeometryType()
        ) || "MultiPolygon".equals(
                geometry.getGeometryType()
        );
    }

    // =========================================
    // 10. XAC DINH XA/PHUONG TU TOA DO
    // =========================================

    @Transactional(readOnly = true)
    public CoordinateAreaResponseDTO resolve(
            Double latitude,
            Double longitude
    ) {

        // =================================
        // 10.1. VALIDATE TOA DO
        // =================================

        if (latitude == null
                || longitude == null
                || !Double.isFinite(latitude)
                || !Double.isFinite(longitude)
                || latitude < -90
                || latitude > 90
                || longitude < -180
                || longitude > 180) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Toa do khong hop le"
            );
        }

        STRtree index = spatialIndex;

        if (index == null) {

            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Du lieu ranh gioi chua san sang"
            );
        }

        // =================================
        // 10.2. TAO DIEM GPS
        // =================================

        // JTS: X = longitude, Y = latitude.
        Point point = geometryFactory.createPoint(
                new Coordinate(longitude, latitude)
        );

        // =================================
        // 10.3. TIM CAC POLYGON CO THE CHUA DIEM
        // =================================

        List<CommuneBoundary> matches =
                new ArrayList<>();

        for (Object value : index.query(
                point.getEnvelopeInternal())) {

            CommuneBoundary boundary =
                    (CommuneBoundary) value;

            if (boundary.geometry().covers(point)) {
                matches.add(boundary);
            }
        }

        // =================================
        // 10.4. KIEM TRA KET QUA
        // =================================

        if (matches.isEmpty()) {

            throw new ResponseStatusException(
                    HttpStatus.UNPROCESSABLE_ENTITY,
                    "Khong xac dinh duoc xa/phuong tai vi tri nay"
            );
        }

        if (matches.size() > 1) {

            throw new ResponseStatusException(
                    HttpStatus.UNPROCESSABLE_ENTITY,
                    "Vi tri thuoc nhieu ranh gioi xa/phuong"
            );
        }

        // =================================
        // 10.5. LAY THONG TIN TU MYSQL
        // =================================

        String communeCode =
                matches.get(0).communeCode();

        Commune commune = communeRepository
                .findByCode(communeCode)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.SERVICE_UNAVAILABLE,
                                "Du lieu ma xa/phuong khong dong bo"
                        )
                );

        if (commune.getProvince() == null) {

            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Xa/phuong chua co thong tin tinh/thanh"
            );
        }

        return new CoordinateAreaResponseDTO(
                commune.getProvince().getCode(),
                commune.getProvince().getName(),
                commune.getCode(),
                commune.getName()
        );
    }
}
