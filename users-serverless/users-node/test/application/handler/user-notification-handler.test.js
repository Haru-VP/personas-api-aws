import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import { UserNotificationHandler } from '../../../src/application/handler/user-notification-handler.js';
import { User } from '../../../src/domain/model/user.js';

describe('UserNotificationHandler', () => {
  it('notifyUserCreated maps the event dto to a user and delegates to the service port', async () => {
    const servicePort = { notifyUserCreated: mock.fn(async () => undefined) };

    await new UserNotificationHandler(servicePort).notifyUserCreated({
      id: '1',
      name: 'Ana Gómez',
      email: 'ana@mail.com',
    });

    assert.deepEqual(
      servicePort.notifyUserCreated.mock.calls[0].arguments[0],
      new User({ id: '1', name: 'Ana Gómez', email: 'ana@mail.com' }),
    );
  });
});
