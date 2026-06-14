/**
 * Lambda: createNote
 * POST /notes
 *
 * Body: { title, content, category, tags?, attachmentUrl? }
 * Returns: 201 + created note object
 */

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';
import { randomUUID } from 'crypto';

const TABLE_NAME = process.env.DYNAMODB_TABLE || 'Notes';
const REGION     = process.env.AWS_REGION      || 'us-east-1';

const ddb    = new DynamoDBClient({ region: REGION });
const docClient = DynamoDBDocumentClient.from(ddb);

/* ─── CORS headers ─────────────────────────────────────────── */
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

/* ─── Validation ────────────────────────────────────────────── */
const VALID_CATEGORIES = ['Personal', 'Work', 'Study', 'Ideas', 'Other'];

const validate = (data) => {
  const errors = [];
  if (!data.title || typeof data.title !== 'string' || !data.title.trim()) {
    errors.push('title is required');
  } else if (data.title.trim().length > 100) {
    errors.push('title must be 100 characters or fewer');
  }
  if (!data.content || typeof data.content !== 'string' || !data.content.trim()) {
    errors.push('content is required');
  }
  if (data.category && !VALID_CATEGORIES.includes(data.category)) {
    errors.push(`category must be one of: ${VALID_CATEGORIES.join(', ')}`);
  }
  if (data.tags && !Array.isArray(data.tags)) {
    errors.push('tags must be an array of strings');
  }
  return errors;
};

/* ─── Handler ───────────────────────────────────────────────── */
export const handler = async (event) => {
  // Handle CORS preflight
  if (event.httpMethod === 'OPTIONS') {
    return response(200, { message: 'OK' });
  }

  let body;
  try {
    body = JSON.parse(event.body || '{}');
  } catch {
    return response(400, { error: 'Invalid JSON body' });
  }

  const errors = validate(body);
  if (errors.length > 0) {
    return response(400, { error: 'Validation failed', details: errors });
  }

  const now  = new Date().toISOString();
  const note = {
    noteId:        randomUUID(),
    title:         body.title.trim(),
    content:       body.content.trim(),
    category:      body.category || 'Other',
    tags:          Array.isArray(body.tags) ? body.tags.map(t => String(t).trim()).filter(Boolean) : [],
    attachmentUrl: body.attachmentUrl || null,
    createdAt:     now,
    updatedAt:     now,
  };

  try {
    await docClient.send(
      new PutCommand({
        TableName: TABLE_NAME,
        Item: note,
        ConditionExpression: 'attribute_not_exists(noteId)',
      })
    );
    return response(201, note);
  } catch (err) {
    console.error('[createNote] DynamoDB error:', err);
    return response(500, { error: 'Failed to create note', details: err.message });
  }
};
