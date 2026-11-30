package com.reto.aws.infrastructure.messaging.adapter;

import com.reto.aws.domain.eventport.IUserEventPublisherPort;
import com.reto.aws.domain.model.User;

import java.util.ArrayList;
import java.util.List;

public class InMemoryUserEventPublisher implements IUserEventPublisherPort {

    private final List<User> publishedUsers = new ArrayList<>();

    @Override
    public void publishUserCreated(User user) {
        publishedUsers.add(user);
    }

    public List<User> publishedUsers() {
        return List.copyOf(publishedUsers);
    }
}
