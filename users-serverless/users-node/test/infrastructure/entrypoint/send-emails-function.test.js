import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { UserNotificationHandler } from '../../../src/application/handler/user-notification-handler.js';
import { UserNotificationUseCase } from '../../../src/domain/usecase/user-notification-use-case.js';
import { buildSendEmailsFunction, handler } from '../../../src/infrastructure/entrypoint/send-emails-function.js';
import { SqsMessageReader } from '../../../src/infrastructure/entrypoint/sqs/sqs-message-reader.js';
import { InMemoryNotificationAdapter } from '../notification/adapter/in-memory-notification-adapter.js';

const userCreatedBody = (id) =>
  JSON.stringify({ eventType: 'USER_CREATED', eventVersion: '1', id, name: 'Ana Gómez', email: 'ana@mail.com' });

const sqsEvent = (...records) => ({ Records: records.map(([messageId, body]) => ({ messageId, body })) });

const functionWith = (notificationAdapter) =>
  buildSendEmailsFunction({
    userNotificationHandler: new UserNotificationHandler(new UserNotificationUseCase(notificationAdapter)),
    messageReader: new SqsMessageReader(),
  });

describe('sendEmails (SQS users-created)', () => {
  it('is wired from the notification bean configuration', () => {
    assert.equal(typeof handler, 'function');
  });

  it('sends one notification per message and reports no failures', async () => {
    const notificationAdapter = new InMemoryNotificationAdapter();

    const response = await functionWith(notificationAdapter)(
      sqsEvent(['m-1', userCreatedBody('1')], ['m-2', userCreatedBody('2')]),
    );

    assert.deepEqual(response, { batchItemFailures: [] });
    assert.equal(notificationAdapter.sentNotifications().length, 2);
  });

  it('reports only the invalid message as a batch item failure', async (t) => {
    t.mock.method(console, 'error', () => undefined);
    const notificationAdapter = new InMemoryNotificationAdapter();

    const response = await functionWith(notificationAdapter)(
      sqsEvent(['m-1', userCreatedBody('1')], ['m-2', 'not json']),
    );

    assert.deepEqual(response, { batchItemFailures: [{ itemIdentifier: 'm-2' }] });
    assert.equal(notificationAdapter.sentNotifications().length, 1);
    assert.equal(console.error.mock.calls[0].arguments[0], 'Could not process message m-2');
  });

  it('reports every message when the notification fails', async (t) => {
    t.mock.method(console, 'error', () => undefined);
    const failingAdapter = { send: async () => Promise.reject(new Error('AuthorizationError')) };

    const response = await functionWith(failingAdapter)(
      sqsEvent(['m-1', userCreatedBody('1')], ['m-2', userCreatedBody('2')]),
    );

    assert.deepEqual(response, { batchItemFailures: [{ itemIdentifier: 'm-1' }, { itemIdentifier: 'm-2' }] });
  });
});
