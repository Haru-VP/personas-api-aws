import { PublishCommand } from '@aws-sdk/client-sns';
import { NotificationPort } from '../../../domain/notificationport/notification-port.js';

export class SnsNotificationAdapter extends NotificationPort {
  #snsClient;
  #topicArn;

  constructor(snsClient, topicArn) {
    super();
    this.#snsClient = snsClient;
    this.#topicArn = topicArn;
  }

  async send(notification) {
    await this.#snsClient.send(
      new PublishCommand({ TopicArn: this.#topicArn, Subject: notification.subject, Message: notification.message }),
    );
  }
}
