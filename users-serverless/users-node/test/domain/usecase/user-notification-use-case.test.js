import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import { Notification } from '../../../src/domain/model/notification.js';
import { User } from '../../../src/domain/model/user.js';
import { UserNotificationUseCase } from '../../../src/domain/usecase/user-notification-use-case.js';

describe('UserNotificationUseCase', () => {
  it('notifyUserCreated sends a notification describing the created user', async () => {
    const notificationPort = { send: mock.fn(async () => undefined) };

    await new UserNotificationUseCase(notificationPort).notifyUserCreated(
      new User({ id: '1', name: 'Ana Gómez', email: 'ana@mail.com' }),
    );

    assert.equal(notificationPort.send.mock.callCount(), 1);
    assert.deepEqual(
      notificationPort.send.mock.calls[0].arguments[0],
      new Notification({
        subject: 'Nuevo usuario creado en Reto AWS',
        message: 'Se creó un nuevo usuario en Reto AWS.\n\nId: 1\nNombre: Ana Gómez\nEmail: ana@mail.com',
      }),
    );
  });

  it('notifyUserCreated propagates a notification failure', async () => {
    const notificationPort = { send: async () => Promise.reject(new Error('sns unavailable')) };

    await assert.rejects(
      new UserNotificationUseCase(notificationPort).notifyUserCreated(
        new User({ id: '1', name: 'Ana', email: 'ana@mail.com' }),
      ),
      { message: 'sns unavailable' },
    );
  });
});
