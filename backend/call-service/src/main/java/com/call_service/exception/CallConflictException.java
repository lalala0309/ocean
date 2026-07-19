package com.call_service.exception;

public class CallConflictException
        extends RuntimeException {

    public CallConflictException(
            String message
    ) {
        super(message);
    }
}