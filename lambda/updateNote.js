/**
 * Lambda: updateNote
 * PUT /notes/{id}
 *
 * Path param: id (noteId)
 * Body: { title?, content?, category?, tags?, attachmentUrl? }
 * Returns: 200 + updated note
 */

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, UpdateCommand, GetCommand } from '@aws-sdk/lib-dynamodb';

const TABLE_NAME = process.env.DYNAMODB_TABLE || 'Notes';
const REGION     = process.env.AWS_REGION      || 'us-east-1';

const ddb       = new DynamoDBClient({ region: REGION });
const docClient = DynamoDBDocumentClient.from(ddb);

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

const VALID_CATEGORIES = ['Personal', 'Work', 'Study', 'Ideas', 'Other'];
const UPDATABLE_FIELDS = ['title', 'content', 'category', 'tags', 'attachmentUrl'];

export const handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return response(200, {});

  const noteId = event.pathParameters?.id;
  if (!noteId) return response(400, { error: 'Missing note ID' });

  let body;
  try {
    body = JSON.parse(event.body || '{}');
  } catch {
    return response(400, { error: 'Invalid JSON body' });
  }

  // Validate updatable fields
  if (body.title !== undefined) {
    if (!body.title.trim()) return response(400, { error: 'title cannot be empty' });
    if (body.title.length > 100) return response(400, { error: 'title must be 100 characters or fewer' });
  }
  if (body.content !== undefined && !body.content.trim()) {
    return response(400, { error: 'content cannot be empty' });
  }
  if (body.category !== undefined && !VALID_CATEGORIES.includes(body.category)) {
    return response(400, { error: `category must be one of: ${VALID_CATEGORIES.join(', ')}` });
  }

  // Build UpdateExpression dynamically
  const updateParts  = ['#updatedAt = :updatedAt'];
  const attrNames    = { '#updatedAt': 'updatedAt' };
  const attrValues   = { ':updatedAt': new Date().toISOString() };

  UPDATABLE_FIELDS.forEach((field) => {
    if (body[field] !== undefined) {
      updateParts.push(`#${field} = :${field}`);
      attrNames[`#${field}`]  = field;
      attrValues[`:${field}`] = field === 'tags' ? body[field] : body[field];
    }
  });

  try {
    const result = await docClient.send(
      new UpdateCommand({
        TableName:                 TABLE_NAME,
        Key:                       { noteId },
        UpdateExpression:          `SET ${updateParts.join(', ')}`,
        ExpressionAttributeNames:  attrNames,
        ExpressionAttributeValues: attrValues,
        ConditionExpression:       'attribute_exists(noteId)',
        ReturnValues:              'ALL_NEW',
      })
    );
    return response(200, result.Attributes);
  } catch (err) {
    if (err.name === 'ConditionalCheckFailedException') {
      return response(404, { error: `Note with id "${noteId}" not found` });
    }
    console.error('[updateNote] DynamoDB error:', err);
    return response(500, { error: 'Failed to update note', details: err.message });
  }
};
