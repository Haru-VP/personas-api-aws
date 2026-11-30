import { InvalidUserError } from '../exception/invalid-user-error.js';
import { UserAlreadyExistsError } from '../exception/user-already-exists-error.js';
import { UserNotFoundError } from '../exception/user-not-found-error.js';
import { User } from '../model/user.js';
import { UserServicePort } from '../serviceport/user-service-port.js';

const NAME_MAX_LENGTH = 100;
const EMAIL_MAX_LENGTH = 150;
const EMAIL_PATTERN = /^[^@\s]+@[^@\s.]+(?:\.[^@\s.]+)+$/;
const FORBIDDEN_NAME_CHARACTERS = /[\p{Cc}\p{Zl}\p{Zp}]/u;
const ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NAME_REQUIRED_MESSAGE = 'El nombre es obligatorio';
const NAME_TOO_LONG_MESSAGE = `El nombre no puede tener más de ${NAME_MAX_LENGTH} caracteres`;
const NAME_INVALID_CHARACTERS_MESSAGE = 'El nombre contiene caracteres no permitidos';
const INVALID_EMAIL_MESSAGE = 'El email no es válido';
const EMAIL_TOO_LONG_MESSAGE = `El email no puede tener más de ${EMAIL_MAX_LENGTH} caracteres`;
const ID_REQUIRED_MESSAGE = 'El id es obligatorio';

const isBlank = (value) => typeof value !== 'string' || value.trim() === '';

const codePointLength = (value) => [...value].length;

const requireId = (id) => {
  if (isBlank(id)) {
    throw new InvalidUserError(ID_REQUIRED_MESSAGE);
  }
  if (!ID_PATTERN.test(id)) {
    throw new UserNotFoundError();
  }
  return id;
};

const normalizeName = (name) => {
  if (isBlank(name)) {
    throw new InvalidUserError(NAME_REQUIRED_MESSAGE);
  }
  const normalized = name.trim();
  if (codePointLength(normalized) > NAME_MAX_LENGTH) {
    throw new InvalidUserError(NAME_TOO_LONG_MESSAGE);
  }
  if (FORBIDDEN_NAME_CHARACTERS.test(normalized)) {
    throw new InvalidUserError(NAME_INVALID_CHARACTERS_MESSAGE);
  }
  return normalized;
};

const normalizeEmail = (email) => {
  if (isBlank(email)) {
    throw new InvalidUserError(INVALID_EMAIL_MESSAGE);
  }
  const normalized = email.trim().toLowerCase();
  if (normalized.length > EMAIL_MAX_LENGTH) {
    throw new InvalidUserError(EMAIL_TOO_LONG_MESSAGE);
  }
  if (!EMAIL_PATTERN.test(normalized)) {
    throw new InvalidUserError(INVALID_EMAIL_MESSAGE);
  }
  return normalized;
};

export class UserUseCase extends UserServicePort {
  #userPersistencePort;

  constructor(userPersistencePort) {
    super();
    this.#userPersistencePort = userPersistencePort;
  }

  async updateUser(id, user) {
    const userId = requireId(id);
    const name = normalizeName(user.name);
    const email = normalizeEmail(user.email);
    const current = await this.#findExisting(userId);
    if (email !== current.email && (await this.#userPersistencePort.existsByEmail(email))) {
      throw new UserAlreadyExistsError();
    }
    const updatedUser = new User({ id: userId, name, email });
    if (!(await this.#userPersistencePort.updateExistingUser(updatedUser))) {
      throw new UserNotFoundError();
    }
    return updatedUser;
  }

  async deleteUser(id) {
    const userId = requireId(id);
    if (!(await this.#userPersistencePort.deleteById(userId))) {
      throw new UserNotFoundError();
    }
  }

  async #findExisting(id) {
    const user = await this.#userPersistencePort.findById(id);
    if (!user) {
      throw new UserNotFoundError();
    }
    return user;
  }
}
