package com.reto.aws.domain.eventport;

import com.reto.aws.domain.model.User;

public interface IUserEventPublisherPort {

    void publishUserCreated(User user);
}
