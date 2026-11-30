import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import { PublishCommand } from '@aws-sdk/client-sns';
import { Notification } from '../../../../src/domain/model/notification.js';
import { SnsNotificationAdapter } from '../../../../src/infrastructure/notification/adapter/sns-notification-adapter.js';

const TOPIC_ARN = 'arn:aws:sns:us-east-2:000000000000:user-notifications-test';

describe('SnsNotificationAdapter', () => {
  it('send publishes the notification to the topic', async () => {
    const snsClient = { send: mock.fn(async () => ({ MessageId: 'm-1' })) };

    await new SnsNotificationAdapter(snsClient, TOPIC_ARN).send(
      new Notification({ subject: 'Asunto', message: 'Mensaje' }),
    );

    const command = snsClient.send.mock.calls[0].arguments[0];
    assert.ok(command instanceof PublishCommand);
    assert.deepEqual(command.input, { TopicArn: TOPIC_ARN, Subject: 'Asunto', Message: 'Mensaje' });
  });

  it('send propagates a publish failure', async () => {
    const snsClient = { send: async () => Promise.reject(new Error('AuthorizationError')) };

    await assert.rejects(
      new SnsNotificationAdapter(snsClient, TOPIC_ARN).send(new Notification({ subject: 'A', message: 'M' })),
      { message: 'AuthorizationError' },
    );
  });
});
