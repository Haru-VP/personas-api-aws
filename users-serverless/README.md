# users-serverless

Serverless users API built with the Serverless Framework v4 on AWS Lambda, API Gateway (HTTP API), DynamoDB, SQS and SNS.

Every create sends a `USER_CREATED` event through SQS, and an asynchronous Lambda turns it into an email notification via SNS.

## Architecture

```
Client ── Cognito access token ──► HTTP API (JWT authorizer, throttling, access logs)
                                     │
        ┌──────────────┬─────────────┼──────────────┐
   GET /users/{id}  POST /users  PUT /users/{id}  DELETE /users/{id}
     getUser         createUser    updateUser       deleteUser
     (Java 21)       (Java 21)     (Node 24)        (Node 24)
        └──────────────┴──────┬──────┴──────────────┘
                              │      DynamoDB users-<stage> (resource policy: only these 4 roles)
                              │
                    createUser ── SQS users-created-<stage> ── 3 failures ──► DLQ (+ CloudWatch alarm)
                                          │
                                   sendEmails (Node 24)
                                          │
                              SNS user-notifications-<stage> (SSE) ──► email
```

| Module | Content |
|---|---|
| `users-java/` | `getUser` and `createUser`: plain Java 21 Lambdas with SnapStart, hexagonal architecture, MapStruct, AWS SDK v2 |
| `users-node/` | `updateUser`, `deleteUser` and `sendEmails`: Node.js 24 ES modules, hexagonal architecture, AWS SDK v3 (provided by the runtime) |
| `serverless.yml` | Functions, HTTP API, DynamoDB table, SQS queue and DLQ, SNS topics, IAM roles, resource policies and alarm |

Each Lambda has its own IAM role with least privilege. The table, the queues and the topics have resource policies that deny any other principal, including administrators.

## API

All routes require `Authorization: Bearer <Cognito access token>`.

| Method | Path | Success | Errors |
|---|---|---|---|
| `POST` | `/users` | `201` + `Location` | `400`, `409` |
| `GET` | `/users/{id}` | `200` | `404` |
| `PUT` | `/users/{id}` | `200` | `400`, `404`, `409` |
| `DELETE` | `/users/{id}` | `204` | `404` |

Validation rules:

- `name` is required, has at most 100 characters and no control characters.
- `email` is required, valid, has at most 150 characters and is unique; it is stored in lowercase.
- `id` is a server-generated UUID. Any other format returns `404`.

Errors follow RFC 7807 with `Content-Type: application/problem+json; charset=utf-8`:

```json
{
  "type": "about:blank",
  "title": "Recurso no encontrado",
  "status": 404,
  "detail": "El usuario no existe",
  "instance": "/users/9a9a9a9a-9a9a-4a9a-9a9a-9a9a9a9a9a9a"
}
```

User-facing messages are in Spanish; code, logs and tests are in English.

## Prerequisites

- Java 21, Node.js 24 and Serverless Framework v4.
- AWS CLI credentials with an MFA session for the target account.
- SSM parameters for the stage (see [`.env.example`](.env.example)):

```powershell
aws ssm put-parameter --name /users-serverless/<stage>/notification-email --type String --value <email>
aws ssm put-parameter --name /users-serverless/<stage>/cognito-user-pool-id --type String --value <user-pool-id>
aws ssm put-parameter --name /users-serverless/<stage>/cognito-client-id --type String --value <app-client-id>
```

## Build and test

```powershell
cd users-java
.\mvnw.cmd -B clean verify
cd ..\users-node
npm test
```

Both test suites enforce 100% coverage: JaCoCo `check` in Java (lines and branches) and the `node --test` coverage thresholds in Node. Always use `clean verify` in Java, because JaCoCo appends to `target/jacoco.exec` across runs.

## Deploy

```powershell
cd users-java
.\mvnw.cmd -B clean package
cd ..
serverless deploy --stage <stage>
```

After the first deploy, confirm the two SNS email subscriptions (notifications and alarms) from the inbox.

## Operations

| Task | How |
|---|---|
| API access logs | CloudWatch log group `/aws/http-api/users-serverless-<stage>` |
| Lambda logs | `/aws/lambda/users-serverless-<stage>-<function>` (JSON format) |
| Failed notifications | The alarm `users-serverless-<stage>-users-created-dlq-not-empty` emails when the DLQ has messages |
| Reprocess the DLQ | Fix the cause, assume the operator role (MFA required) and start a message move task |

```powershell
aws sts assume-role --role-arn arn:aws:iam::<account-id>:role/users-serverless-<stage>-dlq-redrive --role-session-name redrive
aws sqs start-message-move-task --source-arn arn:aws:sqs:<region>:<account-id>:users-created-dlq-<stage>
```

## Known limitations

- DynamoDB write and SQS publish are not atomic (outbox pattern pending).
- SQS delivers at least once, so a notification can be duplicated; `eventId` is included to make the consumer idempotent later.
- Any authenticated user can read or change any user (no ownership check).
- The email uniqueness check is not transactional under concurrent requests.
