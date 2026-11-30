import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { HttpRequestReader } from '../../../../src/infrastructure/entrypoint/http/http-request-reader.js';
import { HttpResponseFactory } from '../../../../src/infrastructure/entrypoint/http/http-response-factory.js';
import { InvalidRequestError } from '../../../../src/infrastructure/exception/invalid-request-error.js';

const VALID_JSON = '{"name":"Ana","email":"ana@mail.com"}';

describe('HttpRequestReader', () => {
  const reader = new HttpRequestReader();

  it('readBody returns the JSON object', () => {
    assert.deepEqual(reader.readBody({ body: VALID_JSON }), { name: 'Ana', email: 'ana@mail.com' });
  });

  it('readBody decodes a base64 body', () => {
    const event = { body: Buffer.from(VALID_JSON).toString('base64'), isBase64Encoded: true };

    assert.deepEqual(reader.readBody(event), { name: 'Ana', email: 'ana@mail.com' });
  });

  for (const body of [undefined, null, '', '   ', 'null', '[1,2]', '"text"', '42', '{not json']) {
    it(`readBody rejects the body ${String(body)}`, () => {
      assert.throws(() => reader.readBody({ body }), InvalidRequestError);
    });
  }

  it('readPathParameter returns the value or undefined', () => {
    assert.equal(reader.readPathParameter({ pathParameters: { id: '1' } }, 'id'), '1');
    assert.equal(reader.readPathParameter({}, 'id'), undefined);
  });
});

describe('HttpResponseFactory', () => {
  const factory = new HttpResponseFactory();
  const securityHeaders = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };

  it('ok returns 200 with JSON and security headers', () => {
    assert.deepEqual(factory.ok({ id: '1' }), {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json; charset=utf-8', ...securityHeaders },
      body: '{"id":"1"}',
    });
  });

  it('noContent returns 204 without body and with security headers', () => {
    assert.deepEqual(factory.noContent(), { statusCode: 204, headers: securityHeaders });
  });

  it('problem returns an RFC 7807 body with the problem content type', () => {
    const response = factory.problem(404, 'El usuario no existe', '/users/1');

    assert.equal(response.statusCode, 404);
    assert.deepEqual(response.headers, { 'Content-Type': 'application/problem+json; charset=utf-8', ...securityHeaders });
    assert.deepEqual(JSON.parse(response.body), {
      type: 'about:blank',
      title: 'Recurso no encontrado',
      status: 404,
      detail: 'El usuario no existe',
      instance: '/users/1',
    });
  });

  it('problem uses the default title for a status without a known title', () => {
    assert.equal(JSON.parse(factory.problem(418, 'detalle', '/users').body).title, 'Error');
  });
});
