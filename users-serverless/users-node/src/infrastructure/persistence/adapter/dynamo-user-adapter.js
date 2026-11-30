import { DeleteCommand, GetCommand, PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { User } from '../../../domain/model/user.js';
import { UserPersistencePort } from '../../../domain/repositoryport/user-persistence-port.js';

const EMAIL_CONDITION = 'email = :email';
const ITEM_EXISTS_CONDITION = 'attribute_exists(id)';
const CONDITIONAL_CHECK_FAILED = 'ConditionalCheckFailedException';

const succeededUnlessConditionFailed = async (operation) => {
  try {
    await operation();
    return true;
  } catch (error) {
    if (error?.name === CONDITIONAL_CHECK_FAILED) {
      return false;
    }
    throw error;
  }
};

export class DynamoUserAdapter extends UserPersistencePort {
  #documentClient;
  #tableName;
  #emailIndexName;

  constructor(documentClient, tableName, emailIndexName) {
    super();
    this.#documentClient = documentClient;
    this.#tableName = tableName;
    this.#emailIndexName = emailIndexName;
  }

  async updateExistingUser(user) {
    return succeededUnlessConditionFailed(() =>
      this.#documentClient.send(
        new PutCommand({
          TableName: this.#tableName,
          Item: { id: user.id, name: user.name, email: user.email },
          ConditionExpression: ITEM_EXISTS_CONDITION,
        }),
      ),
    );
  }

  async findById(id) {
    const { Item } = await this.#documentClient.send(
      new GetCommand({ TableName: this.#tableName, Key: { id }, ConsistentRead: true }),
    );
    return Item ? new User(Item) : null;
  }

  async existsByEmail(email) {
    const { Count } = await this.#documentClient.send(
      new QueryCommand({
        TableName: this.#tableName,
        IndexName: this.#emailIndexName,
        KeyConditionExpression: EMAIL_CONDITION,
        ExpressionAttributeValues: { ':email': email },
        Limit: 1,
      }),
    );
    return Count > 0;
  }

  async deleteById(id) {
    return succeededUnlessConditionFailed(() =>
      this.#documentClient.send(
        new DeleteCommand({ TableName: this.#tableName, Key: { id }, ConditionExpression: ITEM_EXISTS_CONDITION }),
      ),
    );
  }
}
