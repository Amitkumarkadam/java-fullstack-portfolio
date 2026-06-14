/**
 * Lambda: uploadFile
 * POST /upload
 *
 * Body: { fileName: string, contentType: string }
 * Returns: { uploadUrl: string (pre-signed PUT), fileUrl: string (public GET) }
 *
 * The frontend uses uploadUrl to PUT the file directly to S3,
 * then stores fileUrl in the note's attachmentUrl field.
 */

import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'crypto';
import path from 'path';

const BUCKET_NAME = process.env.S3_BUCKET   || 'smart-notes-attachments';
const REGION      = process.env.AWS_REGION   || 'us-east-1';
const URL_EXPIRY  = 300; // 5 minutes

const s3 = new S3Client({ region: REGION });

const CORS = {
  'Access-Control-Allow-Origin':  '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type,Authorization',
};

const response = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', ...CORS },
  body: JSON.stringify(body),
});

/* ─── Allowed MIME types ─────────────────────────────────────── */
const ALLOWED_TYPES = new Set([
  'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
]);

/* ─── Sanitise file name ─────────────────────────────────────── */
const sanitiseFilename = (name) =>
  name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 200);

export const handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return response(200, {});

  let body;
  try {
    body = JSON.parse(event.body || '{}');
  } catch {
    return response(400, { error: 'Invalid JSON body' });
  }

  const { fileName, contentType } = body;

  if (!fileName || typeof fileName !== 'string') {
    return response(400, { error: 'fileName is required' });
  }
  if (!contentType || !ALLOWED_TYPES.has(contentType)) {
    return response(400, {
      error: 'Unsupported contentType',
      allowed: [...ALLOWED_TYPES],
    });
  }

  const ext       = path.extname(sanitiseFilename(fileName)) || '';
  const s3Key     = `uploads/${randomUUID()}${ext}`;

  const command = new PutObjectCommand({
    Bucket:      BUCKET_NAME,
    Key:         s3Key,
    ContentType: contentType,
  });

  try {
    const uploadUrl = await getSignedUrl(s3, command, { expiresIn: URL_EXPIRY });
    const fileUrl   = `https://${BUCKET_NAME}.s3.${REGION}.amazonaws.com/${s3Key}`;

    return response(200, { uploadUrl, fileUrl, s3Key });
  } catch (err) {
    console.error('[uploadFile] Pre-sign error:', err);
    return response(500, { error: 'Failed to generate upload URL', details: err.message });
  }
};
