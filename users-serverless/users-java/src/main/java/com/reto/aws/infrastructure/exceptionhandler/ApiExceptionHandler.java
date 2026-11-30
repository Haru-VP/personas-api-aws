package com.reto.aws.infrastructure.exceptionhandler;

import com.amazonaws.services.lambda.runtime.LambdaLogger;
import com.amazonaws.services.lambda.runtime.events.APIGatewayV2HTTPResponse;
import com.amazonaws.services.lambda.runtime.logging.LogLevel;
import com.reto.aws.domain.exception.InvalidUserException;
import com.reto.aws.domain.exception.UserAlreadyExistsException;
import com.reto.aws.domain.exception.UserNotFoundException;
import com.reto.aws.infrastructure.entrypoint.http.HttpResponseFactory;
import com.reto.aws.infrastructure.exception.InvalidRequestException;

import java.io.PrintWriter;
import java.io.StringWriter;
import java.net.HttpURLConnection;

public class ApiExceptionHandler {

    private static final String INTERNAL_ERROR_MESSAGE = "Ocurrió un error inesperado, intenta de nuevo más tarde";

    private final HttpResponseFactory responseFactory;

    public ApiExceptionHandler(HttpResponseFactory responseFactory) {
        this.responseFactory = responseFactory;
    }

    public APIGatewayV2HTTPResponse toResponse(RuntimeException exception, String instance, LambdaLogger logger) {
        return switch (exception) {
            case InvalidUserException invalidUser ->
                    responseFactory.problem(HttpURLConnection.HTTP_BAD_REQUEST, invalidUser.getMessage(), instance);
            case InvalidRequestException invalidRequest ->
                    responseFactory.problem(HttpURLConnection.HTTP_BAD_REQUEST, invalidRequest.getMessage(), instance);
            case UserNotFoundException notFound ->
                    responseFactory.problem(HttpURLConnection.HTTP_NOT_FOUND, notFound.getMessage(), instance);
            case UserAlreadyExistsException alreadyExists ->
                    responseFactory.problem(HttpURLConnection.HTTP_CONFLICT, alreadyExists.getMessage(), instance);
            default -> {
                logger.log("Unexpected error processing " + instance + System.lineSeparator() + stackTraceOf(exception),
                        LogLevel.ERROR);
                yield responseFactory.problem(HttpURLConnection.HTTP_INTERNAL_ERROR, INTERNAL_ERROR_MESSAGE, instance);
            }
        };
    }

    private static String stackTraceOf(Throwable throwable) {
        StringWriter writer = new StringWriter();
        throwable.printStackTrace(new PrintWriter(writer));
        return writer.toString();
    }
}
