import { toUser } from '../mapper/user-created-event-mapper.js';

export class UserNotificationHandler {
  #userNotificationServicePort;

  constructor(userNotificationServicePort) {
    this.#userNotificationServicePort = userNotificationServicePort;
  }

  async notifyUserCreated(userCreatedEventDto) {
    await this.#userNotificationServicePort.notifyUserCreated(toUser(userCreatedEventDto));
  }
}
