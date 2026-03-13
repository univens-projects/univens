const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const { GetObjectCommand } = require("@aws-sdk/client-s3");
const s3Client = require("../config/s3.config");

const BUCKET_NAME = process.env.AWS_S3_BUCKET_NAME;

/**
 * Generates a pre-signed URL for an S3 object key.
 * @param {string} key - The S3 object key (path).
 * @param {number} expiresIn - Expiration time in seconds (default 1 hour).
 * @returns {Promise<string>} - The pre-signed URL.
 */
exports.generatePresignedUrl = async (key, expiresIn = 3600) => {
  const command = new GetObjectCommand({
    Bucket: BUCKET_NAME,
    Key: key,
  });

  return await getSignedUrl(s3Client, command, { expiresIn });
};

/**
 * Extracts the S3 Key from a full S3 URL.
 * Assumes format: https://bucket.s3.region.amazonaws.com/key
 * @param {string} url - The full S3 URL.
 * @returns {string|null} - The S3 key.
 */
exports.extractKeyFromUrl = (url) => {
  if (!url || !url.includes('.amazonaws.com/')) return null;
  return url.split('.amazonaws.com/')[1];
};
