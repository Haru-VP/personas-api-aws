import { notificationBeans } from '../configuration/notification-bean-configuration.js';
import { createSqsBatchFunction } from './sqs-batch-function.js';

export const buildSendEmailsFunction = ({ userNotificationHandler, messageReader }) =>
  createSqsBatchFunction(async (record) =>
    userNotificationHandler.notifyUserCreated(messageReader.readUserCreatedEvent(record)),
  );

export const handler = buildSendEmailsFunction(notificationBeans);
