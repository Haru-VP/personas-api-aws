package com.reto.aws.domain.usecase;

import com.reto.aws.domain.eventport.IUserEventPublisherPort;
import com.reto.aws.domain.exception.InvalidUserException;
import com.reto.aws.domain.exception.UserAlreadyExistsException;
import com.reto.aws.domain.exception.UserNotFoundException;
import com.reto.aws.domain.model.User;
import com.reto.aws.domain.repositoryport.IUserPersistencePort;
import com.reto.aws.domain.serviceport.IUserServicePort;

import java.util.Locale;
import java.util.UUID;
import java.util.regex.Pattern;

public class UserUseCase implements IUserServicePort {

    private static final int NAME_MAX_LENGTH = 100;
    private static final int EMAIL_MAX_LENGTH = 150;
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^@\\s]++@[^@\\s.]++(?:\\.[^@\\s.]++)++$");
    private static final Pattern FORBIDDEN_NAME_CHARACTERS = Pattern.compile("[\\p{Cc}\\p{Zl}\\p{Zp}]");
    private static final Pattern ID_PATTERN =
            Pattern.compile("^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$", Pattern.CASE_INSENSITIVE);
    private static final String NAME_REQUIRED_MESSAGE = "El nombre es obligatorio";
    private static final String NAME_TOO_LONG_MESSAGE = "El nombre no puede tener más de " + NAME_MAX_LENGTH + " caracteres";
    private static final String NAME_INVALID_CHARACTERS_MESSAGE = "El nombre contiene caracteres no permitidos";
    private static final String INVALID_EMAIL_MESSAGE = "El email no es válido";
    private static final String EMAIL_TOO_LONG_MESSAGE = "El email no puede tener más de " + EMAIL_MAX_LENGTH + " caracteres";
    private static final String ID_REQUIRED_MESSAGE = "El id es obligatorio";

    private final IUserPersistencePort userPersistencePort;
    private final IUserEventPublisherPort userEventPublisherPort;

    public UserUseCase(IUserPersistencePort userPersistencePort, IUserEventPublisherPort userEventPublisherPort) {
        this.userPersistencePort = userPersistencePort;
        this.userEventPublisherPort = userEventPublisherPort;
    }

    @Override
    public User createUser(User user) {
        String name = normalizeName(user.getName());
        String email = normalizeEmail(user.getEmail());
        if (userPersistencePort.existsByEmail(email)) {
            throw new UserAlreadyExistsException();
        }
        User createdUser = userPersistencePort.saveUser(new User(UUID.randomUUID().toString(), name, email));
        userEventPublisherPort.publishUserCreated(createdUser);
        return createdUser;
    }

    @Override
    public User getUserById(String id) {
        if (isBlank(id)) {
            throw new InvalidUserException(ID_REQUIRED_MESSAGE);
        }
        if (!ID_PATTERN.matcher(id).matches()) {
            throw new UserNotFoundException();
        }
        return userPersistencePort.findById(id)
                .orElseThrow(UserNotFoundException::new);
    }

    private String normalizeName(String name) {
        if (isBlank(name)) {
            throw new InvalidUserException(NAME_REQUIRED_MESSAGE);
        }
        String normalized = name.strip();
        if (normalized.codePointCount(0, normalized.length()) > NAME_MAX_LENGTH) {
            throw new InvalidUserException(NAME_TOO_LONG_MESSAGE);
        }
        if (FORBIDDEN_NAME_CHARACTERS.matcher(normalized).find()) {
            throw new InvalidUserException(NAME_INVALID_CHARACTERS_MESSAGE);
        }
        return normalized;
    }

    private String normalizeEmail(String email) {
        if (isBlank(email)) {
            throw new InvalidUserException(INVALID_EMAIL_MESSAGE);
        }
        String normalized = email.strip().toLowerCase(Locale.ROOT);
        if (normalized.length() > EMAIL_MAX_LENGTH) {
            throw new InvalidUserException(EMAIL_TOO_LONG_MESSAGE);
        }
        if (!EMAIL_PATTERN.matcher(normalized).matches()) {
            throw new InvalidUserException(INVALID_EMAIL_MESSAGE);
        }
        return normalized;
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
