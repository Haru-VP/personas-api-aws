import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { notificationBeans } from '../../../src/infrastructure/configuration/notification-bean-configuration.js';

describe('notification bean configuration', () => {
  it('builds every bean from the environment', () => {
    assert.ok(notificationBeans.userNotificationHandler);
    assert.ok(notificationBeans.messageReader);
  });
});
