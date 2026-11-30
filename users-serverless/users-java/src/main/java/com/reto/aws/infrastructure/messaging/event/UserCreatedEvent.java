package com.reto.aws.infrastructure.messaging.event;

public record UserCreatedEvent(
        String eventId,
        String eventType,
        String eventVersion,
        String id,
        String name,
        String email,
        String occurredAt
) {
}
