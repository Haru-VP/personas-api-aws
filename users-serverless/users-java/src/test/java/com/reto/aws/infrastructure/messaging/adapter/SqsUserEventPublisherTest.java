package com.reto.aws.infrastructure.messaging.adapter;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.reto.aws.domain.model.User;
import com.reto.aws.infrastructure.messaging.event.UserCreatedEvent;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import software.amazon.awssdk.core.exception.SdkClientException;
import software.amazon.awssdk.services.sqs.SqsClient;
import software.amazon.awssdk.services.sqs.model.SendMessageRequest;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.UUID;
import java.util.function.Supplier;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SqsUserEventPublisherTest {

    private static final String QUEUE_URL = "https://sqs.us-east-2.amazonaws.com/000000000000/users-created-test";
    private static final Clock FIXED_CLOCK = Clock.fixed(Instant.parse("2026-11-28T15:00:00Z"), ZoneOffset.UTC);
    private static final UUID EVENT_ID = UUID.fromString("5e1d2c3b-4a59-4687-8796-a5b4c3d2e1f0");
    private static final Supplier<UUID> FIXED_EVENT_ID = () -> EVENT_ID;
    private static final User USER = new User("1", "Ana Gómez", "ana@mail.com");

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Mock
    private SqsClient sqsClient;

    @Test
    void publishUserCreated_sendsUserCreatedEventToTheQueue() throws JsonProcessingException {
        new SqsUserEventPublisher(sqsClient, QUEUE_URL, objectMapper, FIXED_CLOCK, FIXED_EVENT_ID).publishUserCreated(USER);

        ArgumentCaptor<SendMessageRequest> captor = ArgumentCaptor.forClass(SendMessageRequest.class);
        verify(sqsClient).sendMessage(captor.capture());
        assertEquals(QUEUE_URL, captor.getValue().queueUrl());
        assertEquals(
                new UserCreatedEvent(EVENT_ID.toString(), "USER_CREATED", "1", "1", "Ana Gómez", "ana@mail.com", "2026-11-28T15:00:00Z"),
                objectMapper.readValue(captor.getValue().messageBody(), UserCreatedEvent.class));
    }

    @Test
    void publishUserCreated_whenSqsFails_doesNotPropagateTheError() {
        when(sqsClient.sendMessage(any(SendMessageRequest.class)))
                .thenThrow(SdkClientException.create("queue unavailable"));
        SqsUserEventPublisher publisher = new SqsUserEventPublisher(sqsClient, QUEUE_URL, objectMapper, FIXED_CLOCK, FIXED_EVENT_ID);

        assertDoesNotThrow(() -> publisher.publishUserCreated(USER));
    }

    @Test
    void publishUserCreated_whenSerializationFails_doesNotSendNorPropagate() throws JsonProcessingException {
        ObjectMapper failingMapper = mock(ObjectMapper.class);
        when(failingMapper.writeValueAsString(any())).thenThrow(new JsonProcessingException("failure") {
        });
        SqsUserEventPublisher publisher = new SqsUserEventPublisher(sqsClient, QUEUE_URL, failingMapper, FIXED_CLOCK, FIXED_EVENT_ID);

        assertDoesNotThrow(() -> publisher.publishUserCreated(USER));
        verifyNoInteractions(sqsClient);
    }
}
