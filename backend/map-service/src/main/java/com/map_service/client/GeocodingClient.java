package com.map_service.client;

import java.util.List;

import com.map_service.dto.AddressSuggestionDTO;
import com.map_service.dto.GeocodingLocationDTO;

public interface GeocodingClient {

    List<AddressSuggestionDTO> autocomplete(
            String input,
            Double latitude,
            Double longitude
    );

    GeocodingLocationDTO getPlaceDetail(
            String placeId
    );

    GeocodingLocationDTO forwardGeocode(
            String address
    );

    GeocodingLocationDTO reverseGeocode(
            Double latitude,
            Double longitude
    );
}