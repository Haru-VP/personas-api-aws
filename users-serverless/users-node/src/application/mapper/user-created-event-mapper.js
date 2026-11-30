import { User } from '../../domain/model/user.js';

export const toUser = (userCreatedEventDto) =>
  new User({ id: userCreatedEventDto.id, name: userCreatedEventDto.name, email: userCreatedEventDto.email });
