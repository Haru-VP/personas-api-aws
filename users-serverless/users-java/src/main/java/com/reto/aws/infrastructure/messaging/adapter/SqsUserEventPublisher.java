package com.reto.aws.infrastructure.messaging.adapter;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.reto.aws.domain.eventport.IUserEventPublisherPort;
import com.reto.aws.domain.model.User;
import com.reto.aws.infrastructure.messaging.event.UserCreatedEvent;
import software.amazon.awssdk.core.exception.SdkException;
import software.amazon.awssdk.services.sqs.SqsClient;
import software.amazon.awssdk.services.sqs.model.SendMessageRequest;

import java.time.Clock;
import java.time.Instant;
import java.util.UUID;
import java.util.function.Supplier;

public class SqsUserEventPublisher implements IUserEventPublisherPort {

    private static final System.Logger LOGGER = System.getLogger(SqsUserEventPublisher.class.getName());
    private static final String USER_CREATED_EVENT_TYPE = "USER_CREATED";
    private static final String USER_CREATED_EVENT_VERSION = "1";

    private final SqsClient sqsClient;
    private final String queueUrl;
    private final ObjectMapper objectMapper;
    private final Clock clock;
    private final Supplier<UUID> eventIdGenerator;

    public SqsUserEventPublisher(SqsClient sqsClient, String queueUrl, ObjectMapper objectMapper, Clock clock,
                                 Supplier<UUID> eventIdGenerator) {
        this.sqsClient = sqsClient;
        this.queueUrl = queueUrl;
        this.objectMapper = objectMapper;
        this.clock = clock;
        this.eventIdGenerator = eventIdGenerator;
    }

    @Override
    public void publishUserCreated(User user) {
        try {
            sqsClient.sendMessage(SendMessageRequest.builder()
                    .queueUrl(queueUrl)
                    .messageBody(toMessageBody(user))
                    .build());
        } catch (SdkException | JsonProcessingException exception) {
            LOGGER.log(System.Logger.Level.ERROR,
                    () -> "Could not publish " + USER_CREATED_EVENT_TYPE + " event for user " + user.getId(), exception);
        }
    }

    private String toMessageBody(User user) throws JsonProcessingException {
        return objectMapper.writeValueAsString(new UserCreatedEvent(
                eventIdGenerator.get().toString(),
                USER_CREATED_EVENT_TYPE,
                USER_CREATED_EVENT_VERSION,
                user.getId(),
                user.getName(),
                user.getEmail(),
                Instant.now(clock).toString()));
    }
}
