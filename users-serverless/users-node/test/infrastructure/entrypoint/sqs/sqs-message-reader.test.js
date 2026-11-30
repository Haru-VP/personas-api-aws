import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SqsMessageReader } from '../../../../src/infrastructure/entrypoint/sqs/sqs-message-reader.js';

const VALID_EVENT = {
  eventType: 'USER_CREATED',
  eventVersion: '1',
  id: '1',
  name: 'Ana Gómez',
  email: 'ana@mail.com',
  occurredAt: '2026-11-28T15:00:00Z',
};

const recordWith = (body) => ({ messageId: 'm-1', body });
const recordWithEvent = (overrides) => recordWith(JSON.stringify({ ...VALID_EVENT, ...overrides }));

describe('SqsMessageReader', () => {
  const reader = new SqsMessageReader();

  it('readUserCreatedEvent returns the user fields of a valid event', () => {
    assert.deepEqual(reader.readUserCreatedEvent(recordWithEvent({})), {
      id: '1',
      name: 'Ana Gómez',
      email: 'ana@mail.com',
    });
  });

  it('rejects a body that is not JSON', () => {
    assert.throws(() => reader.readUserCreatedEvent(recordWith('not json')), {
      name: 'InvalidMessageError',
      message: 'Message body is not valid JSON',
    });
  });

  it('rejects a null body', () => {
    assert.throws(() => reader.readUserCreatedEvent(recordWith('null')), {
      message: 'Unsupported event undefined version undefined',
    });
  });

  it('rejects an unknown event type', () => {
    assert.throws(() => reader.readUserCreatedEvent(recordWithEvent({ eventType: 'USER_DELETED' })), {
      message: 'Unsupported event USER_DELETED version 1',
    });
  });

  it('rejects an unsupported event version', () => {
    assert.throws(() => reader.readUserCreatedEvent(recordWithEvent({ eventVersion: '2' })), {
      message: 'Unsupported event USER_CREATED version 2',
    });
  });

  for (const field of ['id', 'name', 'email']) {
    for (const value of [undefined, '  ', 7]) {
      it(`rejects the event when ${field} is ${JSON.stringify(value)}`, () => {
        assert.throws(() => reader.readUserCreatedEvent(recordWithEvent({ [field]: value })), {
          message: `Event field ${field} is required`,
        });
      });
    }
  }
});
