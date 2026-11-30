package com.reto.aws.infrastructure.exceptionhandler;

public record ProblemDetail(String type, String title, int status, String detail, String instance) {
}
