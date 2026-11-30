import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { UserHandler } from '../../../src/application/handler/user-handler.js';
import { UserUseCase } from '../../../src/domain/usecase/user-use-case.js';
import { beans } from '../../../src/infrastructure/configuration/bean-configuration.js';
import { buildDeleteUserFunction, handler as deleteHandler } from '../../../src/infrastructure/entrypoint/delete-user-function.js';
import { buildUpdateUserFunction, handler as updateHandler } from '../../../src/infrastructure/entrypoint/update-user-function.js';
import { InMemoryUserAdapter, SEED_IDS } from '../persistence/adapter/in-memory-user-adapter.js';

const MISSING_ID = '9a9a9a9a-9a9a-4a9a-9a9a-9a9a9a9a9a9a';

const eventFor = (id, body) => ({ pathParameters: id === undefined ? undefined : { id }, body });

const inMemoryBeans = () => ({ ...beans, userHandler: new UserHandler(new UserUseCase(new InMemoryUserAdapter())) });

describe('Lambda handlers', () => {
  it('are wired from the bean configuration', () => {
    assert.equal(typeof updateHandler, 'function');
    assert.equal(typeof deleteHandler, 'function');
  });
});

describe('updateUser (PUT /users/{id})', () => {
  const updateUser = buildUpdateUserFunction(inMemoryBeans());

  it('updates an existing user and returns 200', async () => {
    const response = await updateUser(eventFor(SEED_IDS.ana, '{"name":"Ana G.","email":"ana.g@mail.com"}'));

    assert.equal(response.statusCode, 200);
    assert.deepEqual(JSON.parse(response.body), { id: SEED_IDS.ana, name: 'Ana G.', email: 'ana.g@mail.com' });
  });

  it('returns 404 when the user does not exist', async () => {
    const response = await updateUser(eventFor(MISSING_ID, '{"name":"X","email":"x@mail.com"}'));

    assert.equal(response.statusCode, 404);
  });

  it('returns 409 when the email belongs to another user', async () => {
    const response = await updateUser(eventFor(SEED_IDS.carlos, '{"name":"Carlos","email":"LAURA.DIAZ@mail.com"}'));

    assert.equal(response.statusCode, 409);
  });

  it('returns 400 when the body is missing', async () => {
    assert.equal((await updateUser(eventFor(SEED_IDS.ana, undefined))).statusCode, 400);
  });

  it('returns 500 on an unexpected error', async (t) => {
    t.mock.method(console, 'error', () => undefined);
    const failingHandler = { updateUser: async () => Promise.reject(new TypeError('failure')) };
    const fn = buildUpdateUserFunction({ ...beans, userHandler: failingHandler });

    assert.equal((await fn(eventFor(SEED_IDS.ana, '{"name":"Ana","email":"ana@mail.com"}'))).statusCode, 500);
  });
});

describe('deleteUser (DELETE /users/{id})', () => {
  const deleteUser = buildDeleteUserFunction(inMemoryBeans());

  it('deletes an existing user and returns 204', async () => {
    assert.equal((await deleteUser(eventFor(SEED_IDS.laura))).statusCode, 204);
  });

  it('returns 404 when the user no longer exists', async () => {
    assert.equal((await deleteUser(eventFor(SEED_IDS.laura))).statusCode, 404);
  });

  it('returns 400 when the id is missing', async () => {
    assert.equal((await deleteUser(eventFor(undefined))).statusCode, 400);
  });
});
