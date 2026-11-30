import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { InvalidUserError } from '../../../src/domain/exception/invalid-user-error.js';
import { UserAlreadyExistsError } from '../../../src/domain/exception/user-already-exists-error.js';
import { UserNotFoundError } from '../../../src/domain/exception/user-not-found-error.js';
import { HttpResponseFactory } from '../../../src/infrastructure/entrypoint/http/http-response-factory.js';
import { InvalidRequestError } from '../../../src/infrastructure/exception/invalid-request-error.js';
import { ApiExceptionHandler } from '../../../src/infrastructure/exceptionhandler/api-exception-handler.js';

const INSTANCE = '/users/7f3c2a1e-5b4d-4c3a-9e8f-1a2b3c4d5e6f';

describe('ApiExceptionHandler', () => {
  const handler = new ApiExceptionHandler(new HttpResponseFactory());

  const cases = [
    [new InvalidUserError('El nombre es obligatorio'), 400, 'Solicitud inválida'],
    [new InvalidRequestError('El cuerpo de la petición es obligatorio'), 400, 'Solicitud inválida'],
    [new UserNotFoundError(), 404, 'Recurso no encontrado'],
    [new UserAlreadyExistsError(), 409, 'Conflicto'],
  ];

  for (const [error, status, title] of cases) {
    it(`${error.name} maps to a ${status} problem with the error message`, (t) => {
      const logError = t.mock.method(console, 'error', () => undefined);

      const response = handler.toResponse(error, INSTANCE);

      assert.equal(response.statusCode, status);
      assert.deepEqual(JSON.parse(response.body), { type: 'about:blank', title, status, detail: error.message, instance: INSTANCE });
      assert.equal(logError.mock.callCount(), 0);
    });
  }

  for (const error of [new TypeError('internal detail'), undefined]) {
    it(`an unexpected error (${String(error)}) returns 500 without leaking details and logs it with the path`, (t) => {
      const logError = t.mock.method(console, 'error', () => undefined);

      const response = handler.toResponse(error, INSTANCE);

      assert.equal(response.statusCode, 500);
      assert.equal(response.body.includes('internal detail'), false);
      assert.equal(JSON.parse(response.body).detail, 'Ocurrió un error inesperado, intenta de nuevo más tarde');
      assert.deepEqual(logError.mock.calls[0].arguments, [`Unexpected error processing ${INSTANCE}`, error]);
    });
  }
});
