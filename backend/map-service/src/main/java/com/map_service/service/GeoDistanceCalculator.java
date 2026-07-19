package com.map_service.service;

import org.springframework.stereotype.Component;

@Component
public class GeoDistanceCalculator {

    private static final double EARTH_RADIUS_METERS =
            6_371_000.0;

    public double calculateMeters(
            double latitude1,
            double longitude1,
            double latitude2,
            double longitude2
    ) {
        double firstLatitude =
                Math.toRadians(latitude1);

        double secondLatitude =
                Math.toRadians(latitude2);

        double latitudeDelta =
                Math.toRadians(
                        latitude2 - latitude1
                );

        double longitudeDelta =
                Math.toRadians(
                        longitude2 - longitude1
                );

        double a =
                Math.sin(latitudeDelta / 2)
                        * Math.sin(latitudeDelta / 2)
                        + Math.cos(firstLatitude)
                        * Math.cos(secondLatitude)
                        * Math.sin(longitudeDelta / 2)
                        * Math.sin(longitudeDelta / 2);

        double c =
                2 * Math.atan2(
                        Math.sqrt(a),
                        Math.sqrt(1 - a)
                );

        return EARTH_RADIUS_METERS * c;
    }
}