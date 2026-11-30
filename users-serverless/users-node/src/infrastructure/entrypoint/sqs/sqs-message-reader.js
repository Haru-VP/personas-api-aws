import { InvalidMessageError } from '../../exception/invalid-message-error.js';

const USER_CREATED_EVENT_TYPE = 'USER_CREATED';
const SUPPORTED_EVENT_VERSION = '1';
const REQUIRED_FIELDS = ['id', 'name', 'email'];

const parse = (body) => {
  try {
    return JSON.parse(body);
  } catch {
    throw new InvalidMessageError('Message body is not valid JSON');
  }
};

const isFilled = (value) => typeof value === 'string' && value.trim() !== '';

export class SqsMessageReader {
  readUserCreatedEvent(record) {
    const event = parse(record.body);
    if (event?.eventType !== USER_CREATED_EVENT_TYPE || event.eventVersion !== SUPPORTED_EVENT_VERSION) {
      throw new InvalidMessageError(`Unsupported event ${event?.eventType} version ${event?.eventVersion}`);
    }
    const missingField = REQUIRED_FIELDS.find((field) => !isFilled(event[field]));
    if (missingField) {
      throw new InvalidMessageError(`Event field ${missingField} is required`);
    }
    return { id: event.id, name: event.name, email: event.email };
  }
}
