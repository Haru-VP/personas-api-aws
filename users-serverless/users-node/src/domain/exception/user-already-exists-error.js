export class UserAlreadyExistsError extends Error {
  constructor() {
    super('El email ya está registrado');
    this.name = 'UserAlreadyExistsError';
  }
}
