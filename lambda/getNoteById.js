/**
 * Lambda: getNoteById
 * GET /notes/{id}
 *
 * Path param: id (noteId)
 * Returns: 200 + note object | 404
 */

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand } from '@aws-sdk/lib-dynamodb';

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

export const handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return response(200, {});

  const noteId = event.pathParameters?.id;
  if (!noteId) {
    return response(400, { error: 'Missing note ID' });
  }

  try {
    const result = await docClient.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: { noteId },
      })
    );

    if (!result.Item) {
      return response(404, { error: `Note with id "${noteId}" not found` });
    }

    return response(200, result.Item);
  } catch (err) {
    console.error('[getNoteById] DynamoDB error:', err);
    return response(500, { error: 'Failed to retrieve note', details: err.message });
  }
};
