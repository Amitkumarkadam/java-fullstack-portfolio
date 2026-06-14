/**
 * Lambda: getAllNotes
 * GET /notes
 *
 * Query params: ?category=Work  (optional filter)
 * Returns: 200 + array of notes
 */

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, ScanCommand } from '@aws-sdk/lib-dynamodb';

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

  const category = event.queryStringParameters?.category || '';

  const params = {
    TableName: TABLE_NAME,
  };

  // Optional category filter
  if (category) {
    params.FilterExpression    = '#cat = :cat';
    params.ExpressionAttributeNames  = { '#cat': 'category' };
    params.ExpressionAttributeValues = { ':cat': category };
  }

  try {
    // Paginate through all items (DynamoDB Scan returns max 1 MB per call)
    let notes = [];
    let lastKey;

    do {
      if (lastKey) params.ExclusiveStartKey = lastKey;
      const result = await docClient.send(new ScanCommand(params));
      notes  = notes.concat(result.Items || []);
      lastKey = result.LastEvaluatedKey;
    } while (lastKey);

    // Sort by createdAt descending (newest first)
    notes.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return response(200, notes);
  } catch (err) {
    console.error('[getAllNotes] DynamoDB error:', err);
    return response(500, { error: 'Failed to retrieve notes', details: err.message });
  }
};
