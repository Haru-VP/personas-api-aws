package com.reto.aws.infrastructure.exceptionhandler;

import com.amazonaws.services.lambda.runtime.LambdaLogger;
import com.amazonaws.services.lambda.runtime.events.APIGatewayV2HTTPResponse;
import com.amazonaws.services.lambda.runtime.logging.LogLevel;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.reto.aws.domain.exception.InvalidUserException;
import com.reto.aws.domain.exception.UserAlreadyExistsException;
import com.reto.aws.domain.exception.UserNotFoundException;
import com.reto.aws.infrastructure.entrypoint.http.HttpResponseFactory;
import com.reto.aws.infrastructure.exception.InvalidRequestException;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

class ApiExceptionHandlerTest {

    private static final String INSTANCE = "/users/7f3c2a1e-5b4d-4c3a-9e8f-1a2b3c4d5e6f";

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final ApiExceptionHandler handler = new ApiExceptionHandler(new HttpResponseFactory(objectMapper));
    private final LambdaLogger logger = mock(LambdaLogger.class);

    @Test
    void toResponse_whenInvalidUser_returns400ProblemWithTheDomainMessage() throws JsonProcessingException {
        APIGatewayV2HTTPResponse response = handler.toResponse(new InvalidUserException("El nombre es obligatorio"), INSTANCE, logger);

        assertEquals(new ProblemDetail("about:blank", "Solicitud inválida", 400, "El nombre es obligatorio", INSTANCE),
                problemOf(response));
        verifyNoInteractions(logger);
    }

    @Test
    void toResponse_whenInvalidRequest_returns400() throws JsonProcessingException {
        APIGatewayV2HTTPResponse response = handler.toResponse(new InvalidRequestException("sin body"), INSTANCE, logger);

        assertEquals(400, problemOf(response).status());
        assertEquals("sin body", problemOf(response).detail());
    }

    @Test
    void toResponse_whenUserNotFound_returns404() throws JsonProcessingException {
        APIGatewayV2HTTPResponse response = handler.toResponse(new UserNotFoundException(), INSTANCE, logger);

        assertEquals(new ProblemDetail("about:blank", "Recurso no encontrado", 404, "El usuario no existe", INSTANCE),
                problemOf(response));
    }

    @Test
    void toResponse_whenUserAlreadyExists_returns409() throws JsonProcessingException {
        APIGatewayV2HTTPResponse response = handler.toResponse(new UserAlreadyExistsException(), INSTANCE, logger);

        assertEquals(new ProblemDetail("about:blank", "Conflicto", 409, "El email ya está registrado", INSTANCE),
                problemOf(response));
    }

    @Test
    void toResponse_whenUnexpectedError_returns500WithoutLeakingDetailsAndLogsTheStackTrace() throws JsonProcessingException {
        APIGatewayV2HTTPResponse response = handler.toResponse(new IllegalStateException("internal detail"), INSTANCE, logger);

        assertEquals(500, response.getStatusCode());
        assertFalse(response.getBody().contains("internal detail"));
        assertEquals("Error interno del servidor", problemOf(response).title());
        ArgumentCaptor<String> logMessage = ArgumentCaptor.forClass(String.class);
        verify(logger).log(logMessage.capture(), eq(LogLevel.ERROR));
        assertTrue(logMessage.getValue().startsWith("Unexpected error processing " + INSTANCE));
        assertTrue(logMessage.getValue().contains("java.lang.IllegalStateException: internal detail"));
        assertTrue(logMessage.getValue().contains("\tat "));
    }

    private ProblemDetail problemOf(APIGatewayV2HTTPResponse response) throws JsonProcessingException {
        return objectMapper.readValue(response.getBody(), ProblemDetail.class);
    }
}
