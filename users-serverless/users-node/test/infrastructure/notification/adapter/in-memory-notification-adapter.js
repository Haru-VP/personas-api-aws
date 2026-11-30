import { NotificationPort } from '../../../../src/domain/notificationport/notification-port.js';

export class InMemoryNotificationAdapter extends NotificationPort {
  #sentNotifications = [];

  async send(notification) {
    this.#sentNotifications.push(notification);
  }

  sentNotifications() {
    return [...this.#sentNotifications];
  }
}
