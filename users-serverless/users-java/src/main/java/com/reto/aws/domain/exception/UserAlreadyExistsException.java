package com.reto.aws.domain.exception;

public class UserAlreadyExistsException extends RuntimeException {
    public UserAlreadyExistsException() {
        super("El email ya está registrado");
    }
}
