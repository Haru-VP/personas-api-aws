export const requiredVariable = (environment, name) => {
  const value = environment[name];
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`Missing environment variable ${name}`);
  }
  return value;
};

export const AWS_CLIENT_CONFIGURATION = Object.freeze({
  maxAttempts: 2,
  requestHandler: { connectionTimeout: 2000, requestTimeout: 4000 },
});
