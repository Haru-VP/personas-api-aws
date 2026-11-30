import { User } from '../../../../src/domain/model/user.js';
import { UserPersistencePort } from '../../../../src/domain/repositoryport/user-persistence-port.js';

export const SEED_IDS = Object.freeze({
  ana: '0b6f5d0e-3c1a-4f2e-8d7c-6b5a4e3d2c1b',
  carlos: '1c7e6f5d-4b3a-4e2d-9c8b-7a6f5e4d3c2b',
  laura: '2d8f7e6a-5c4b-4f3e-8d9c-8b7a6f5e4d3c',
});

const SEED_USERS = [
  new User({ id: SEED_IDS.ana, name: 'Ana Gómez', email: 'ana.gomez@mail.com' }),
  new User({ id: SEED_IDS.carlos, name: 'Carlos Ruiz', email: 'carlos.ruiz@mail.com' }),
  new User({ id: SEED_IDS.laura, name: 'Laura Díaz', email: 'laura.diaz@mail.com' }),
];

export class InMemoryUserAdapter extends UserPersistencePort {
  #users = new Map(SEED_USERS.map((user) => [user.id, user]));

  async updateExistingUser(user) {
    if (!this.#users.has(user.id)) {
      return false;
    }
    this.#users.set(user.id, user);
    return true;
  }

  async findById(id) {
    return this.#users.get(id) ?? null;
  }

  async existsByEmail(email) {
    return [...this.#users.values()].some((user) => user.email === email);
  }

  async deleteById(id) {
    return this.#users.delete(id);
  }
}
