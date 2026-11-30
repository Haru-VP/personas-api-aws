export class Notification {
  constructor({ subject, message }) {
    this.subject = subject;
    this.message = message;
    Object.freeze(this);
  }
}
