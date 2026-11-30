import { Notification } from '../model/notification.js';
import { UserNotificationServicePort } from '../serviceport/user-notification-service-port.js';

const USER_CREATED_SUBJECT = 'Nuevo usuario creado en Reto AWS';

const userCreatedMessage = (user) =>
  ['Se creó un nuevo usuario en Reto AWS.', '', `Id: ${user.id}`, `Nombre: ${user.name}`, `Email: ${user.email}`].join(
    '\n',
  );

export class UserNotificationUseCase extends UserNotificationServicePort {
  #notificationPort;

  constructor(notificationPort) {
    super();
    this.#notificationPort = notificationPort;
  }

  async notifyUserCreated(user) {
    await this.#notificationPort.send(new Notification({ subject: USER_CREATED_SUBJECT, message: userCreatedMessage(user) }));
  }
}
