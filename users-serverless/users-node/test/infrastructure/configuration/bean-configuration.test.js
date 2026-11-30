import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { beans } from '../../../src/infrastructure/configuration/bean-configuration.js';

describe('bean configuration', () => {
  it('builds every bean from the environment', () => {
    assert.ok(beans.userHandler);
    assert.ok(beans.requestReader);
    assert.ok(beans.responseFactory);
    assert.ok(beans.exceptionHandler);
  });
});
