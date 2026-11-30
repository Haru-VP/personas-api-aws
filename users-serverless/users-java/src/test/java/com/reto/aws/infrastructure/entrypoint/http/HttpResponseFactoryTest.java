package com.reto.aws.infrastructure.entrypoint.http;

import com.amazonaws.services.lambda.runtime.events.APIGatewayV2HTTPResponse;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.reto.aws.application.dto.response.UserResponseDto;
import com.reto.aws.infrastructure.exceptionhandler.ProblemDetail;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class HttpResponseFactoryTest {

    private static final String CONTENT_TYPE = "Content-Type";
    private static final String APPLICATION_JSON = "application/json; charset=utf-8";
    private static final String APPLICATION_PROBLEM_JSON = "application/problem+json; charset=utf-8";

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final HttpResponseFactory factory = new HttpResponseFactory(objectMapper);
    private final UserResponseDto user = new UserResponseDto("1", "Ana", "ana@mail.com");

    @Test
    void ok_returns200WithJsonBodyAndSecurityHeaders() {
        APIGatewayV2HTTPResponse response = factory.ok(user);

        assertEquals(200, response.getStatusCode());
        assertEquals("{\"id\":\"1\",\"name\":\"Ana\",\"email\":\"ana@mail.com\"}", response.getBody());
        assertEquals(Map.of(CONTENT_TYPE, APPLICATION_JSON, "Cache-Control", "no-store", "X-Content-Type-Options", "nosniff"),
                response.getHeaders());
    }

    @Test
    void created_returns201WithLocationAndSecurityHeaders() {
        APIGatewayV2HTTPResponse response = factory.created(user, "/users/1");

        assertEquals(201, response.getStatusCode());
        assertEquals("/users/1", response.getHeaders().get("Location"));
        assertEquals(APPLICATION_JSON, response.getHeaders().get(CONTENT_TYPE));
        assertEquals("no-store", response.getHeaders().get("Cache-Control"));
    }

    @Test
    void problem_returnsRfc7807BodyWithProblemContentType() throws JsonProcessingException {
        APIGatewayV2HTTPResponse response = factory.problem(404, "El usuario no existe", "/users/1");

        assertEquals(404, response.getStatusCode());
        assertEquals(APPLICATION_PROBLEM_JSON, response.getHeaders().get(CONTENT_TYPE));
        assertEquals("nosniff", response.getHeaders().get("X-Content-Type-Options"));
        assertEquals(new ProblemDetail("about:blank", "Recurso no encontrado", 404, "El usuario no existe", "/users/1"),
                objectMapper.readValue(response.getBody(), ProblemDetail.class));
    }

    @Test
    void problem_whenStatusHasNoKnownTitle_usesTheDefaultTitle() throws JsonProcessingException {
        APIGatewayV2HTTPResponse response = factory.problem(418, "detalle", "/users");

        assertEquals("Error", objectMapper.readValue(response.getBody(), ProblemDetail.class).title());
    }

    @Test
    void ok_whenSerializationFails_throwsIllegalState() throws JsonProcessingException {
        ObjectMapper failingMapper = mock(ObjectMapper.class);
        when(failingMapper.writeValueAsString(any())).thenThrow(new JsonProcessingException("failure") {
        });
        HttpResponseFactory failingFactory = new HttpResponseFactory(failingMapper);

        assertThrows(IllegalStateException.class, () -> failingFactory.ok(user));
    }
}
