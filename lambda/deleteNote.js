/**
 * Lambda: deleteNote
 * DELETE /notes/{id}
 *
 * Path param: id (noteId)
 * Deletes the DynamoDB record and, if present, the associated S3 object.
 * Returns: 200 on success | 404 if not found
 */

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, DeleteCommand, GetCommand } from '@aws-sdk/lib-dynamodb';
import { S3Client, DeleteObjectCommand } from '@aws-sdk/client-s3';

const TABLE_NAME  = process.env.DYNAMODB_TABLE  || 'Notes';
const BUCKET_NAME = process.env.S3_BUCKET        || 'smart-notes-attachments';
const REGION      = process.env.AWS_REGION        || 'us-east-1';

const ddb       = new DynamoDBClient({ region: REGION });
const docClient = DynamoDBDocumentClient.from(ddb);
const s3        = new S3Client({ region: REGION });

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

/**
 * Extract S3 object key from a full S3 URL.
 * e.g. https://bucket.s3.amazonaws.com/uploads/file.pdf → uploads/file.pdf
 */
const extractS3Key = (url) => {
  try {
    const parsed = new URL(url);
    return parsed.pathname.startsWith('/') ? parsed.pathname.slice(1) : parsed.pathname;
  } catch {
    return null;
  }
};

export const handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return response(200, {});

  const noteId = event.pathParameters?.id;
  if (!noteId) return response(400, { error: 'Missing note ID' });

  // Fetch note first to get attachmentUrl
  let attachmentUrl;
  try {
    const existing = await docClient.send(
      new GetCommand({ TableName: TABLE_NAME, Key: { noteId } })
    );
    if (!existing.Item) {
      return response(404, { error: `Note with id "${noteId}" not found` });
    }
    attachmentUrl = existing.Item.attachmentUrl;
  } catch (err) {
    console.error('[deleteNote] GetItem error:', err);
    return response(500, { error: 'Failed to retrieve note', details: err.message });
  }

  // Delete from DynamoDB
  try {
    await docClient.send(
      new DeleteCommand({ TableName: TABLE_NAME, Key: { noteId } })
    );
  } catch (err) {
    console.error('[deleteNote] DeleteItem error:', err);
    return response(500, { error: 'Failed to delete note', details: err.message });
  }

  // Best-effort: delete S3 attachment if present
  if (attachmentUrl) {
    const key = extractS3Key(attachmentUrl);
    if (key) {
      try {
        await s3.send(new DeleteObjectCommand({ Bucket: BUCKET_NAME, Key: key }));
        console.log(`[deleteNote] Deleted S3 object: ${key}`);
      } catch (s3Err) {
        // Non-fatal – log and continue
        console.warn('[deleteNote] S3 delete warning:', s3Err.message);
      }
    }
  }

  return response(200, { message: 'Note deleted successfully', noteId });
};
