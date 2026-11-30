import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { UserHandler } from '../../../src/application/handler/user-handler.js';
import { UserUseCase } from '../../../src/domain/usecase/user-use-case.js';
import { beans } from '../../../src/infrastructure/configuration/bean-configuration.js';
import { buildDeleteUserFunction, handler as deleteHandler } from '../../../src/infrastructure/entrypoint/delete-user-function.js';
import { buildUpdateUserFunction, handler as updateHandler } from '../../../src/infrastructure/entrypoint/update-user-function.js';
import { InMemoryUserAdapter, SEED_IDS } from '../persistence/adapter/in-memory-user-adapter.js';

const MISSING_ID = '9a9a9a9a-9a9a-4a9a-9a9a-9a9a9a9a9a9a';
const PROBLEM_JSON = 'application/problem+json; charset=utf-8';

const eventFor = (id, body) => ({
  rawPath: `/users/${id}`,
  pathParameters: id === undefined ? undefined : { id },
  body,
});

const inMemoryBeans = () => ({ ...beans, userHandler: new UserHandler(new UserUseCase(new InMemoryUserAdapter())) });

const problemOf = (response) => JSON.parse(response.body);

describe('Lambda handlers', () => {
  it('are wired from the bean configuration', () => {
    assert.equal(typeof updateHandler, 'function');
    assert.equal(typeof deleteHandler, 'function');
  });
});

describe('updateUser (PUT /users/{id})', () => {
  it('updates an existing user and returns 200', async () => {
    const updateUser = buildUpdateUserFunction(inMemoryBeans());

    const response = await updateUser(eventFor(SEED_IDS.ana, '{"name":"Ana G.","email":"ana.g@mail.com"}'));

    assert.equal(response.statusCode, 200);
    assert.deepEqual(JSON.parse(response.body), { id: SEED_IDS.ana, name: 'Ana G.', email: 'ana.g@mail.com' });
  });

  it('returns a 404 problem with the request path when the user does not exist', async () => {
    const updateUser = buildUpdateUserFunction(inMemoryBeans());

    const response = await updateUser(eventFor(MISSING_ID, '{"name":"X","email":"x@mail.com"}'));

    assert.equal(response.statusCode, 404);
    assert.equal(response.headers['Content-Type'], PROBLEM_JSON);
    assert.deepEqual(problemOf(response), {
      type: 'about:blank',
      title: 'Recurso no encontrado',
      status: 404,
      detail: 'El usuario no existe',
      instance: `/users/${MISSING_ID}`,
    });
  });

  it('returns 409 without echoing the email when it belongs to another user', async () => {
    const updateUser = buildUpdateUserFunction(inMemoryBeans());

    const response = await updateUser(eventFor(SEED_IDS.carlos, '{"name":"Carlos","email":"LAURA.DIAZ@mail.com"}'));

    assert.equal(response.statusCode, 409);
    assert.equal(problemOf(response).detail, 'El email ya está registrado');
    assert.equal(response.body.toLowerCase().includes('laura.diaz'), false);
  });

  it('returns 400 with the validation message when the name has a line break', async () => {
    const updateUser = buildUpdateUserFunction(inMemoryBeans());

    const response = await updateUser(eventFor(SEED_IDS.ana, '{"name":"Ana\\nHaz clic aquí","email":"ana@mail.com"}'));

    assert.equal(response.statusCode, 400);
    assert.equal(problemOf(response).detail, 'El nombre contiene caracteres no permitidos');
  });

  it('returns 400 when the body is missing', async () => {
    const updateUser = buildUpdateUserFunction(inMemoryBeans());

    const response = await updateUser(eventFor(SEED_IDS.ana, undefined));

    assert.equal(response.statusCode, 400);
    assert.equal(problemOf(response).detail, 'El cuerpo de la petición es obligatorio');
  });

  it('returns 500 on an unexpected error', async (t) => {
    t.mock.method(console, 'error', () => undefined);
    const failingHandler = { updateUser: async () => Promise.reject(new TypeError('failure')) };
    const updateUser = buildUpdateUserFunction({ ...beans, userHandler: failingHandler });

    const response = await updateUser(eventFor(SEED_IDS.ana, '{"name":"Ana","email":"ana@mail.com"}'));

    assert.equal(response.statusCode, 500);
    assert.equal(response.body.includes('failure'), false);
  });
});

describe('deleteUser (DELETE /users/{id})', () => {
  it('deletes an existing user and returns 204', async () => {
    const deleteUser = buildDeleteUserFunction(inMemoryBeans());

    const response = await deleteUser(eventFor(SEED_IDS.laura));

    assert.equal(response.statusCode, 204);
    assert.equal(response.body, undefined);
  });

  it('returns 404 when the user was already deleted', async () => {
    const deleteUser = buildDeleteUserFunction(inMemoryBeans());
    await deleteUser(eventFor(SEED_IDS.laura));

    const response = await deleteUser(eventFor(SEED_IDS.laura));

    assert.equal(response.statusCode, 404);
    assert.equal(problemOf(response).detail, 'El usuario no existe');
  });

  it('returns 404 when the id is not a uuid', async () => {
    const deleteUser = buildDeleteUserFunction(inMemoryBeans());

    assert.equal((await deleteUser(eventFor('admin-test'))).statusCode, 404);
  });

  it('returns 400 when the id is missing', async () => {
    const deleteUser = buildDeleteUserFunction(inMemoryBeans());

    const response = await deleteUser(eventFor(undefined));

    assert.equal(response.statusCode, 400);
    assert.equal(problemOf(response).detail, 'El id es obligatorio');
  });
});
