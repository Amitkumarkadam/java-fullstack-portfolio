/**
 * Lambda: searchNotes
 * GET /notes/search?keyword=<term>
 *
 * Searches title, content, category, and tags using DynamoDB FilterExpression.
 * Returns: 200 + array of matching notes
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

  const keyword = (event.queryStringParameters?.keyword || '').trim();

  if (!keyword) {
    return response(400, { error: 'keyword query parameter is required' });
  }

  if (keyword.length > 200) {
    return response(400, { error: 'keyword must be 200 characters or fewer' });
  }

  // DynamoDB FilterExpression: case-insensitive contains on title, content, category
  // Note: DynamoDB's `contains` is case-sensitive, so we store a lowercase version
  // Workaround: fetch all and filter in Lambda (acceptable for notes-scale data).
  // For large datasets, consider DynamoDB + OpenSearch integration.

  const params = {
    TableName: TABLE_NAME,
  };

  try {
    let notes = [];
    let lastKey;

    do {
      if (lastKey) params.ExclusiveStartKey = lastKey;
      const result = await docClient.send(new ScanCommand(params));
      notes  = notes.concat(result.Items || []);
      lastKey = result.LastEvaluatedKey;
    } while (lastKey);

    // In-Lambda case-insensitive filter
    const kw = keyword.toLowerCase();
    const matched = notes.filter((note) => {
      const inTitle    = note.title?.toLowerCase().includes(kw);
      const inContent  = note.content?.toLowerCase().includes(kw);
      const inCategory = note.category?.toLowerCase().includes(kw);
      const inTags     = Array.isArray(note.tags) && note.tags.some((t) => t.toLowerCase().includes(kw));
      return inTitle || inContent || inCategory || inTags;
    });

    // Sort: newest first
    matched.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return response(200, matched);
  } catch (err) {
    console.error('[searchNotes] DynamoDB error:', err);
    return response(500, { error: 'Search failed', details: err.message });
  }
};
