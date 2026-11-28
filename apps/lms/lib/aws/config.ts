// Use explicit keys when supplied; otherwise let the SDK use AWS_PROFILE,
// credential_process, or an attached IAM role through its default provider chain.
const accessKeyId = process.env.AWS_ACCESS_KEY_ID
const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY

export const awsClientConfig = {
  region: process.env.AWS_REGION || "us-east-1",
  ...(accessKeyId && secretAccessKey
    ? {
        credentials: {
          accessKeyId,
          secretAccessKey,
          ...(process.env.AWS_SESSION_TOKEN
            ? { sessionToken: process.env.AWS_SESSION_TOKEN }
            : {}),
        },
      }
    : {}),
}
