const { S3Client, GetObjectCommand, PutObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');

/**
 * Configure S3 Client
 * Supports both AWS and LocalStack/MinIO (Docker)
 */
const s3Client = new S3Client({
  region: process.env.AWS_REGION || 'ap-south-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
  // If S3_ENDPOINT is defined (in Docker), use it. Otherwise, defaults to AWS.
  endpoint: process.env.S3_ENDPOINT || undefined,
  // Required for MinIO/LocalStack to work correctly
  forcePathStyle: !!process.env.S3_ENDPOINT,
});

const BUCKET_NAME = process.env.S3_BUCKET_NAME || 'zainee-parivar-media-uploads';

/**
 * Generate a Presigned URL for UPLOADING
 */
const generateUploadUrl = async (fileName, contentType) => {
  const command = new PutObjectCommand({
    Bucket: BUCKET_NAME,
    Key: fileName,
    ContentType: contentType,
  });

  return await getSignedUrl(s3Client, command, { expiresIn: 3600 });
};

/**
 * Generate a Presigned URL for VIEWING
 */
const generateViewUrl = async (fileKey) => {
  const command = new GetObjectCommand({
    Bucket: BUCKET_NAME,
    Key: fileKey,
  });

  return await getSignedUrl(s3Client, command, { expiresIn: 3600 });
};

const uploadBuffer = async (fileName, buffer, contentType) => {
  const command = new PutObjectCommand({
    Bucket: BUCKET_NAME,
    Key: fileName,
    Body: buffer,
    ContentType: contentType,
  });
  return await s3Client.send(command);
};

const pipeViewStream = async (fileKey, res) => {
  const command = new GetObjectCommand({
    Bucket: BUCKET_NAME,
    Key: fileKey,
  });
  const response = await s3Client.send(command);
  res.setHeader('Content-Type', response.ContentType);
  response.Body.pipe(res);
};

module.exports = {
  generateUploadUrl,
  generateViewUrl,
  uploadBuffer,
  pipeViewStream,
};
