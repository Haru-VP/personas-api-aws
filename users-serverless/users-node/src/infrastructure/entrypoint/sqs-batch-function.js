const toBatchItemFailure = (record, result) => {
  console.error(`Could not process message ${record.messageId}`, result.reason);
  return { itemIdentifier: record.messageId };
};

export const createSqsBatchFunction = (processRecord) => async (event) => {
  const results = await Promise.allSettled(event.Records.map(async (record) => processRecord(record)));
  const batchItemFailures = results.flatMap((result, index) =>
    result.status === 'rejected' ? [toBatchItemFailure(event.Records[index], result)] : [],
  );
  return { batchItemFailures };
};
