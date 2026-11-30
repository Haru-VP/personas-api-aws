package com.reto.aws.domain.usecase;

import com.reto.aws.domain.eventport.IUserEventPublisherPort;
import com.reto.aws.domain.exception.InvalidUserException;
import com.reto.aws.domain.exception.UserAlreadyExistsException;
import com.reto.aws.domain.exception.UserNotFoundException;
import com.reto.aws.domain.model.User;
import com.reto.aws.domain.repositoryport.IUserPersistencePort;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.InOrder;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserUseCaseTest {

    private static final String USER_ID = "7f3c2a1e-5b4d-4c3a-9e8f-1a2b3c4d5e6f";
    private static final String EMOJI = "😀";

    @Mock
    private IUserPersistencePort userPersistencePort;

    @Mock
    private IUserEventPublisherPort userEventPublisherPort;

    private UserUseCase userUseCase;

    @BeforeEach
    void setUp() {
        userUseCase = new UserUseCase(userPersistencePort, userEventPublisherPort);
    }

    @Test
    void createUser_whenValid_assignsIdNormalizesDataAndSavesIt() {
        when(userPersistencePort.existsByEmail("ana@mail.com")).thenReturn(false);
        when(userPersistencePort.saveUser(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        User result = userUseCase.createUser(new User(null, " Ana ", " Ana@Mail.com "));

        assertNotNull(result.getId());
        assertEquals("Ana", result.getName());
        assertEquals("ana@mail.com", result.getEmail());
        InOrder order = inOrder(userPersistencePort, userEventPublisherPort);
        order.verify(userPersistencePort).saveUser(any(User.class));
        order.verify(userEventPublisherPort).publishUserCreated(result);
    }

    @Test
    void createUser_whenNameAndEmailHaveTheMaximumLength_savesIt() {
        String name = "a".repeat(99) + EMOJI;
        String email = "a".repeat(141) + "@mail.com";
        when(userPersistencePort.saveUser(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        User result = userUseCase.createUser(new User(null, name, email));

        assertEquals(name, result.getName());
        assertEquals(email, result.getEmail());
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"   "})
    void createUser_whenNameIsBlank_throwsException(String name) {
        assertInvalidUser(new User(null, name, "ana@mail.com"), "El nombre es obligatorio");
    }

    @Test
    void createUser_whenNameIsTooLong_throwsException() {
        assertInvalidUser(new User(null, "a".repeat(100) + EMOJI, "ana@mail.com"),
                "El nombre no puede tener más de 100 caracteres");
    }

    @ParameterizedTest
    @ValueSource(strings = {"Ana\nHaz clic aquí", "Ana\tGómez", "Ana\u0000", "Ana Gómez", "Ana\u0085"})
    void createUser_whenNameHasControlCharacters_throwsException(String name) {
        assertInvalidUser(new User(null, name, "ana@mail.com"), "El nombre contiene caracteres no permitidos");
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"ana-mail.com", "ana@mail", "ana@@mail.com", "ana @mail.com", "ana@mail..com"})
    void createUser_whenEmailIsInvalid_throwsException(String email) {
        assertInvalidUser(new User(null, "Ana", email), "El email no es válido");
    }

    @Test
    void createUser_whenEmailIsTooLong_throwsException() {
        assertInvalidUser(new User(null, "Ana", "a".repeat(142) + "@mail.com"),
                "El email no puede tener más de 150 caracteres");
    }

    @Test
    void createUser_whenEmailAlreadyExists_throwsExceptionWithoutEchoingTheEmail() {
        when(userPersistencePort.existsByEmail("ana@mail.com")).thenReturn(true);
        User user = new User(null, "Ana", "Ana@Mail.com");

        UserAlreadyExistsException exception = assertThrows(UserAlreadyExistsException.class, () -> userUseCase.createUser(user));

        assertEquals("El email ya está registrado", exception.getMessage());
        verify(userPersistencePort, never()).saveUser(any());
        verifyNoInteractions(userEventPublisherPort);
    }

    @Test
    void getUser_whenExists_returnsIt() {
        when(userPersistencePort.findById(USER_ID)).thenReturn(Optional.of(new User(USER_ID, "Ana", "ana@mail.com")));

        assertEquals("Ana", userUseCase.getUserById(USER_ID).getName());
    }

    @Test
    void getUser_whenIdIsAnUppercaseUuid_looksItUp() {
        String uppercaseId = USER_ID.toUpperCase();
        when(userPersistencePort.findById(uppercaseId)).thenReturn(Optional.empty());

        assertThrows(UserNotFoundException.class, () -> userUseCase.getUserById(uppercaseId));
        verify(userPersistencePort).findById(uppercaseId);
    }

    @Test
    void getUser_whenNotExists_throwsExceptionWithoutEchoingTheId() {
        when(userPersistencePort.findById(USER_ID)).thenReturn(Optional.empty());

        UserNotFoundException exception = assertThrows(UserNotFoundException.class, () -> userUseCase.getUserById(USER_ID));

        assertEquals("El usuario no existe", exception.getMessage());
    }

    @ParameterizedTest
    @ValueSource(strings = {"999", "admin-test", "7f3c2a1e5b4d4c3a9e8f1a2b3c4d5e6f", "7f3c2a1e-5b4d-4c3a-9e8f-1a2b3c4d5e6fx"})
    void getUser_whenIdIsNotAUuid_throwsNotFoundWithoutQueryingThePersistence(String id) {
        assertThrows(UserNotFoundException.class, () -> userUseCase.getUserById(id));
        verifyNoInteractions(userPersistencePort);
    }

    @Test
    void getUser_whenIdIsHuge_throwsNotFoundWithoutQueryingThePersistence() {
        String hugeId = "a".repeat(3000);

        assertThrows(UserNotFoundException.class, () -> userUseCase.getUserById(hugeId));
        verifyNoInteractions(userPersistencePort);
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"   "})
    void getUser_whenIdIsBlank_throwsException(String id) {
        assertThrows(InvalidUserException.class, () -> userUseCase.getUserById(id));
        verifyNoInteractions(userPersistencePort);
    }

    private void assertInvalidUser(User user, String expectedMessage) {
        InvalidUserException exception = assertThrows(InvalidUserException.class, () -> userUseCase.createUser(user));

        assertEquals(expectedMessage, exception.getMessage());
        verifyNoInteractions(userPersistencePort, userEventPublisherPort);
    }
}
