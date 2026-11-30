import assert from 'node:assert/strict';
import { beforeEach, describe, it, mock } from 'node:test';
import { InvalidUserError } from '../../../src/domain/exception/invalid-user-error.js';
import { UserAlreadyExistsError } from '../../../src/domain/exception/user-already-exists-error.js';
import { UserNotFoundError } from '../../../src/domain/exception/user-not-found-error.js';
import { User } from '../../../src/domain/model/user.js';
import { UserUseCase } from '../../../src/domain/usecase/user-use-case.js';

const USER_ID = '7f3c2a1e-5b4d-4c3a-9e8f-1a2b3c4d5e6f';
const MISSING_ID = '9a9a9a9a-9a9a-4a9a-9a9a-9a9a9a9a9a9a';
const EMOJI = '😀';
const EXISTING_USER = new User({ id: USER_ID, name: 'Ana', email: 'ana@mail.com' });
const NON_UUID_IDS = ['999', 'admin-test', '7f3c2a1e5b4d4c3a9e8f1a2b3c4d5e6f', `${USER_ID}x`, 'a'.repeat(3000)];

describe('UserUseCase', () => {
  let persistencePort;
  let useCase;

  beforeEach(() => {
    persistencePort = {
      findById: mock.fn(async (id) => (id === EXISTING_USER.id ? EXISTING_USER : null)),
      existsByEmail: mock.fn(async () => false),
      updateExistingUser: mock.fn(async () => true),
      deleteById: mock.fn(async () => true),
    };
    useCase = new UserUseCase(persistencePort);
  });

  const assertInvalidUser = async (promise, message) => {
    await assert.rejects(promise, { name: InvalidUserError.name, message });
    assert.equal(persistencePort.findById.mock.callCount(), 0);
  };

  describe('updateUser', () => {
    it('normalizes the data and updates the existing user', async () => {
      const result = await useCase.updateUser(USER_ID, { name: ' Ana María ', email: ' Ana.Maria@Mail.com ' });

      const expected = new User({ id: USER_ID, name: 'Ana María', email: 'ana.maria@mail.com' });
      assert.deepEqual(result, expected);
      assert.equal(persistencePort.existsByEmail.mock.calls[0].arguments[0], 'ana.maria@mail.com');
      assert.deepEqual(persistencePort.updateExistingUser.mock.calls[0].arguments[0], expected);
    });

    it('accepts the maximum name and email lengths', async () => {
      const name = `${'a'.repeat(99)}${EMOJI}`;
      const email = `${'a'.repeat(141)}@mail.com`;

      const result = await useCase.updateUser(USER_ID, { name, email });

      assert.equal(result.name, name);
      assert.equal(result.email, email);
    });

    it('skips the duplicate check when the email does not change', async () => {
      await useCase.updateUser(USER_ID, { name: 'Ana', email: 'ANA@mail.com' });

      assert.equal(persistencePort.existsByEmail.mock.callCount(), 0);
      assert.equal(persistencePort.updateExistingUser.mock.callCount(), 1);
    });

    it('throws without echoing the email when it belongs to another user', async () => {
      persistencePort.existsByEmail.mock.mockImplementation(async () => true);

      await assert.rejects(useCase.updateUser(USER_ID, { name: 'Ana', email: 'carlos@mail.com' }), {
        name: UserAlreadyExistsError.name,
        message: 'El email ya está registrado',
      });
      assert.equal(persistencePort.updateExistingUser.mock.callCount(), 0);
    });

    it('throws without echoing the id when the user does not exist', async () => {
      await assert.rejects(useCase.updateUser(MISSING_ID, { name: 'Ana', email: 'ana@mail.com' }), {
        name: UserNotFoundError.name,
        message: 'El usuario no existe',
      });
      assert.equal(persistencePort.updateExistingUser.mock.callCount(), 0);
    });

    it('throws when the user is deleted between the read and the conditional update', async () => {
      persistencePort.updateExistingUser.mock.mockImplementation(async () => false);

      await assert.rejects(useCase.updateUser(USER_ID, { name: 'Ana', email: 'ana@mail.com' }), UserNotFoundError);
    });

    for (const id of NON_UUID_IDS) {
      it(`throws not found without querying when the id is not a uuid (${id.slice(0, 40)})`, async () => {
        await assert.rejects(useCase.updateUser(id, { name: 'Ana', email: 'ana@mail.com' }), UserNotFoundError);
        assert.equal(persistencePort.findById.mock.callCount(), 0);
      });
    }

    it('looks up an uppercase uuid', async () => {
      await assert.rejects(
        useCase.updateUser(USER_ID.toUpperCase(), { name: 'Ana', email: 'ana@mail.com' }),
        UserNotFoundError,
      );
      assert.equal(persistencePort.findById.mock.calls[0].arguments[0], USER_ID.toUpperCase());
    });

    for (const id of [undefined, null, '', '   ', 7]) {
      it(`throws when the id is blank (${String(id)})`, async () => {
        await assertInvalidUser(useCase.updateUser(id, { name: 'Ana', email: 'ana@mail.com' }), 'El id es obligatorio');
      });
    }

    for (const name of [undefined, null, '', '   ', 42]) {
      it(`throws when the name is missing (${String(name)})`, async () => {
        await assertInvalidUser(useCase.updateUser(USER_ID, { name, email: 'ana@mail.com' }), 'El nombre es obligatorio');
      });
    }

    it('throws when the name is too long', async () => {
      await assertInvalidUser(
        useCase.updateUser(USER_ID, { name: `${'a'.repeat(100)}${EMOJI}`, email: 'ana@mail.com' }),
        'El nombre no puede tener más de 100 caracteres',
      );
    });

    for (const name of ['Ana\nHaz clic aquí', 'Ana\tGómez', 'Ana\u0000', 'Ana Gómez', 'Ana\u0085']) {
      it(`throws when the name has control characters (${JSON.stringify(name)})`, async () => {
        await assertInvalidUser(
          useCase.updateUser(USER_ID, { name, email: 'ana@mail.com' }),
          'El nombre contiene caracteres no permitidos',
        );
      });
    }

    for (const email of [undefined, '', 'ana-mail.com', 'ana@mail', 'ana@@mail.com', 'ana @mail.com', 'ana@mail..com']) {
      it(`throws when the email is invalid (${String(email)})`, async () => {
        await assertInvalidUser(useCase.updateUser(USER_ID, { name: 'Ana', email }), 'El email no es válido');
      });
    }

    it('throws when the email is too long', async () => {
      await assertInvalidUser(
        useCase.updateUser(USER_ID, { name: 'Ana', email: `${'a'.repeat(142)}@mail.com` }),
        'El email no puede tener más de 150 caracteres',
      );
    });
  });

  describe('deleteUser', () => {
    it('deletes the existing user with a single conditional call', async () => {
      await useCase.deleteUser(USER_ID);

      assert.equal(persistencePort.deleteById.mock.calls[0].arguments[0], USER_ID);
      assert.equal(persistencePort.findById.mock.callCount(), 0);
    });

    it('throws when the user does not exist', async () => {
      persistencePort.deleteById.mock.mockImplementation(async () => false);

      await assert.rejects(useCase.deleteUser(MISSING_ID), { name: UserNotFoundError.name, message: 'El usuario no existe' });
    });

    for (const id of NON_UUID_IDS) {
      it(`throws not found without deleting when the id is not a uuid (${id.slice(0, 40)})`, async () => {
        await assert.rejects(useCase.deleteUser(id), UserNotFoundError);
        assert.equal(persistencePort.deleteById.mock.callCount(), 0);
      });
    }

    it('throws when the id is blank', async () => {
      await assert.rejects(useCase.deleteUser(' '), { name: InvalidUserError.name, message: 'El id es obligatorio' });
      assert.equal(persistencePort.deleteById.mock.callCount(), 0);
    });
  });
});
