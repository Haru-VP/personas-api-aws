import { SNSClient } from '@aws-sdk/client-sns';
import { UserNotificationHandler } from '../../application/handler/user-notification-handler.js';
import { UserNotificationUseCase } from '../../domain/usecase/user-notification-use-case.js';
import { SqsMessageReader } from '../entrypoint/sqs/sqs-message-reader.js';
import { SnsNotificationAdapter } from '../notification/adapter/sns-notification-adapter.js';
import { AWS_CLIENT_CONFIGURATION, requiredVariable } from './environment.js';

const NOTIFICATIONS_TOPIC_ARN_VARIABLE = 'NOTIFICATIONS_TOPIC_ARN';

export const notificationBeans = Object.freeze({
  userNotificationHandler: new UserNotificationHandler(
    new UserNotificationUseCase(
      new SnsNotificationAdapter(new SNSClient(AWS_CLIENT_CONFIGURATION), requiredVariable(process.env, NOTIFICATIONS_TOPIC_ARN_VARIABLE)),
    ),
  ),
  messageReader: new SqsMessageReader(),
});
