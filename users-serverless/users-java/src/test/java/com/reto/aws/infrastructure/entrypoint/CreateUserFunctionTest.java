package com.reto.aws.infrastructure.entrypoint;

import com.amazonaws.services.lambda.runtime.Context;
import com.amazonaws.services.lambda.runtime.LambdaLogger;
import com.amazonaws.services.lambda.runtime.events.APIGatewayV2HTTPEvent;
import com.amazonaws.services.lambda.runtime.events.APIGatewayV2HTTPResponse;
import com.reto.aws.application.handler.UserHandler;
import com.reto.aws.application.mapper.IUserDtoMapper;
import com.reto.aws.domain.usecase.UserUseCase;
import com.reto.aws.infrastructure.configuration.BeanConfiguration;
import com.reto.aws.infrastructure.messaging.adapter.InMemoryUserEventPublisher;
import com.reto.aws.infrastructure.persistence.adapter.InMemoryUserAdapter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mapstruct.factory.Mappers;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class CreateUserFunctionTest {

    private static final String USERS_RAW_PATH = "/users";
    private static final String PROBLEM_JSON = "application/problem+json; charset=utf-8";

    private final InMemoryUserEventPublisher eventPublisher = new InMemoryUserEventPublisher();
    private final CreateUserFunction function = new CreateUserFunction(
            new UserHandler(
                    new UserUseCase(new InMemoryUserAdapter(), eventPublisher),
                    Mappers.getMapper(IUserDtoMapper.class)),
            BeanConfiguration.requestReader(),
            BeanConfiguration.responseFactory(),
            BeanConfiguration.exceptionHandler());
    private final Context context = mock(Context.class);
    private final LambdaLogger logger = mock(LambdaLogger.class);

    @BeforeEach
    void setUp() {
        when(context.getLogger()).thenReturn(logger);
    }

    @Test
    void defaultConstructor_wiresDependenciesFromBeanConfiguration() {
        assertNotNull(new CreateUserFunction());
    }

    @Test
    void handleRequest_whenValidBody_returns201WithLocation() {
        APIGatewayV2HTTPResponse response = function.handleRequest(
                eventWithBody("{\"name\":\"Pedro\",\"email\":\"pedro.create@mail.com\"}"), context);

        assertEquals(201, response.getStatusCode());
        assertTrue(response.getHeaders().get("Location").startsWith(USERS_RAW_PATH + "/"));
        assertTrue(response.getBody().contains("\"email\":\"pedro.create@mail.com\""));
        assertEquals(1, eventPublisher.publishedUsers().size());
        assertEquals("pedro.create@mail.com", eventPublisher.publishedUsers().getFirst().getEmail());
    }

    @Test
    void handleRequest_whenBodyIsMissing_returns400() {
        assertEquals(400, function.handleRequest(eventWithBody(null), context).getStatusCode());
    }

    @Test
    void handleRequest_whenEmailIsInvalid_returns400ProblemWithTheDomainMessage() {
        APIGatewayV2HTTPResponse response = function.handleRequest(
                eventWithBody("{\"name\":\"Pedro\",\"email\":\"not-an-email\"}"), context);

        assertEquals(400, response.getStatusCode());
        assertEquals(PROBLEM_JSON, response.getHeaders().get("Content-Type"));
        assertEquals("{\"type\":\"about:blank\",\"title\":\"Solicitud inválida\",\"status\":400,"
                + "\"detail\":\"El email no es válido\",\"instance\":\"/users\"}", response.getBody());
        assertFalse(response.getHeaders().containsKey("Location"));
    }

    @Test
    void handleRequest_whenEmailAlreadyExists_returns409() {
        APIGatewayV2HTTPResponse response = function.handleRequest(
                eventWithBody("{\"name\":\"Another Ana\",\"email\":\"ANA.GOMEZ@mail.com\"}"), context);

        assertEquals(409, response.getStatusCode());
        assertTrue(response.getBody().contains("\"detail\":\"El email ya está registrado\""));
        assertFalse(response.getBody().contains("ana.gomez"));
        assertTrue(eventPublisher.publishedUsers().isEmpty());
    }

    private APIGatewayV2HTTPEvent eventWithBody(String body) {
        return APIGatewayV2HTTPEvent.builder().withRawPath(USERS_RAW_PATH).withBody(body).build();
    }
}
