package com.map_service.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.map_service.client.GeocodingClient;
import com.map_service.dto.AddressSuggestionDTO;
import com.map_service.dto.GeocodingLocationDTO;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class GeocodingService {

    private final GeocodingClient geocodingClient;

    public List<AddressSuggestionDTO> autocomplete(
            String input,
            Double latitude,
            Double longitude
    ) {

        return geocodingClient.autocomplete(
                input,
                latitude,
                longitude
        );
    }

    public GeocodingLocationDTO getPlaceDetail(
            String placeId
    ) {

        return geocodingClient.getPlaceDetail(
                placeId
        );
    }

    public GeocodingLocationDTO forwardGeocode(
            String address
    ) {

        return geocodingClient.forwardGeocode(
                address
        );
    }

    public GeocodingLocationDTO reverseGeocode(
            Double latitude,
            Double longitude
    ) {

        return geocodingClient.reverseGeocode(
                latitude,
                longitude
        );
    }
}