package com.reto.aws.infrastructure.persistence.adapter;

import com.reto.aws.domain.model.User;
import com.reto.aws.domain.repositoryport.IUserPersistencePort;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

public class InMemoryUserAdapter implements IUserPersistencePort {

    public static final String ANA_ID = "0b6f5d0e-3c1a-4f2e-8d7c-6b5a4e3d2c1b";

    private static final List<User> SEED_USERS = List.of(
            new User(ANA_ID, "Ana Gómez", "ana.gomez@mail.com"),
            new User("1c7e6f5d-4b3a-4e2d-9c8b-7a6f5e4d3c2b", "Carlos Ruiz", "carlos.ruiz@mail.com"),
            new User("2d8f7e6a-5c4b-4f3e-8d9c-8b7a6f5e4d3c", "Laura Díaz", "laura.diaz@mail.com")
    );

    private final Map<String, User> users = new ConcurrentHashMap<>();

    public InMemoryUserAdapter() {
        SEED_USERS.forEach(this::saveUser);
    }

    @Override
    public User saveUser(User user) {
        users.put(user.getId(), user);
        return user;
    }

    @Override
    public Optional<User> findById(String id) {
        return Optional.ofNullable(users.get(id));
    }

    @Override
    public boolean existsByEmail(String email) {
        return users.values().stream().anyMatch(user -> user.getEmail().equals(email));
    }
}
