import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { NotificationPort } from '../../../src/domain/notificationport/notification-port.js';
import { UserPersistencePort } from '../../../src/domain/repositoryport/user-persistence-port.js';
import { UserNotificationServicePort } from '../../../src/domain/serviceport/user-notification-service-port.js';
import { UserServicePort } from '../../../src/domain/serviceport/user-service-port.js';

describe('Domain ports', () => {
  for (const method of ['updateExistingUser', 'findById', 'existsByEmail', 'deleteById']) {
    it(`UserPersistencePort.${method} requires an implementation`, async () => {
      await assert.rejects(new UserPersistencePort()[method](), /is not implemented/);
    });
  }

  for (const method of ['updateUser', 'deleteUser']) {
    it(`UserServicePort.${method} requires an implementation`, async () => {
      await assert.rejects(new UserServicePort()[method](), /is not implemented/);
    });
  }

  it('NotificationPort.send requires an implementation', async () => {
    await assert.rejects(new NotificationPort().send(), /is not implemented/);
  });

  it('UserNotificationServicePort.notifyUserCreated requires an implementation', async () => {
    await assert.rejects(new UserNotificationServicePort().notifyUserCreated(), /is not implemented/);
  });
});
