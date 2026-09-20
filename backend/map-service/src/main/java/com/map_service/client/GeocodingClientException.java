package com.map_service.client;

public class GeocodingClientException extends RuntimeException {

    public GeocodingClientException(
            String message
    ) {
        super(message);
    }

    public GeocodingClientException(
            String message,
            Throwable cause
    ) {
        super(message, cause);
    }
}