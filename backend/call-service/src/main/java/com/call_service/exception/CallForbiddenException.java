package com.call_service.exception;

public class CallForbiddenException
        extends RuntimeException {

    public CallForbiddenException(
            String message
    ) {
        super(message);
    }
}