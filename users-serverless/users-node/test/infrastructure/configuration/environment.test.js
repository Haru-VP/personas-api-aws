import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { requiredVariable } from '../../../src/infrastructure/configuration/environment.js';

describe('requiredVariable', () => {
  it('returns the value when present', () => {
    assert.equal(requiredVariable({ USERS_TABLE: 'users-dev' }, 'USERS_TABLE'), 'users-dev');
  });

  for (const value of [undefined, '', '   ']) {
    it(`fails fast when the value is ${JSON.stringify(value)}`, () => {
      assert.throws(() => requiredVariable({ USERS_TABLE: value }, 'USERS_TABLE'), {
        message: 'Missing environment variable USERS_TABLE',
      });
    });
  }
});
