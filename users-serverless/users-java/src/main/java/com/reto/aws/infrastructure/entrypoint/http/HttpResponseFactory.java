package com.reto.aws.infrastructure.entrypoint.http;

import com.amazonaws.services.lambda.runtime.events.APIGatewayV2HTTPResponse;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.reto.aws.infrastructure.exceptionhandler.ProblemDetail;

import java.net.HttpURLConnection;
import java.util.HashMap;
import java.util.Map;

public class HttpResponseFactory {

    private static final String CONTENT_TYPE_HEADER = "Content-Type";
    private static final String LOCATION_HEADER = "Location";
    private static final String CACHE_CONTROL_HEADER = "Cache-Control";
    private static final String CONTENT_TYPE_OPTIONS_HEADER = "X-Content-Type-Options";
    private static final String APPLICATION_JSON = "application/json; charset=utf-8";
    private static final String APPLICATION_PROBLEM_JSON = "application/problem+json; charset=utf-8";
    private static final String NO_STORE = "no-store";
    private static final String NO_SNIFF = "nosniff";
    private static final String PROBLEM_TYPE = "about:blank";
    private static final String DEFAULT_PROBLEM_TITLE = "Error";
    private static final Map<Integer, String> PROBLEM_TITLES = Map.of(
            HttpURLConnection.HTTP_BAD_REQUEST, "Solicitud inválida",
            HttpURLConnection.HTTP_NOT_FOUND, "Recurso no encontrado",
            HttpURLConnection.HTTP_CONFLICT, "Conflicto",
            HttpURLConnection.HTTP_INTERNAL_ERROR, "Error interno del servidor");

    private final ObjectMapper objectMapper;

    public HttpResponseFactory(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public APIGatewayV2HTTPResponse ok(Object body) {
        return build(HttpURLConnection.HTTP_OK, body, Map.of(CONTENT_TYPE_HEADER, APPLICATION_JSON));
    }

    public APIGatewayV2HTTPResponse created(Object body, String location) {
        return build(HttpURLConnection.HTTP_CREATED, body,
                Map.of(CONTENT_TYPE_HEADER, APPLICATION_JSON, LOCATION_HEADER, location));
    }

    public APIGatewayV2HTTPResponse problem(int statusCode, String detail, String instance) {
        ProblemDetail problemDetail = new ProblemDetail(
                PROBLEM_TYPE, PROBLEM_TITLES.getOrDefault(statusCode, DEFAULT_PROBLEM_TITLE), statusCode, detail, instance);
        return build(statusCode, problemDetail, Map.of(CONTENT_TYPE_HEADER, APPLICATION_PROBLEM_JSON));
    }

    private APIGatewayV2HTTPResponse build(int statusCode, Object body, Map<String, String> headers) {
        return APIGatewayV2HTTPResponse.builder()
                .withStatusCode(statusCode)
                .withHeaders(withSecurityHeaders(headers))
                .withBody(toJson(body))
                .build();
    }

    private Map<String, String> withSecurityHeaders(Map<String, String> headers) {
        Map<String, String> allHeaders = new HashMap<>(headers);
        allHeaders.put(CACHE_CONTROL_HEADER, NO_STORE);
        allHeaders.put(CONTENT_TYPE_OPTIONS_HEADER, NO_SNIFF);
        return Map.copyOf(allHeaders);
    }

    private String toJson(Object body) {
        try {
            return objectMapper.writeValueAsString(body);
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("Could not serialize the response", exception);
        }
    }
}
