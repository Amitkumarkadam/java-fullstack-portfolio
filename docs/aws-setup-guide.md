# AWS Setup Guide – Smart Notes

Complete step-by-step instructions for deploying Smart Notes on AWS.
Estimated setup time: **45–60 minutes**.

---

## Prerequisites

- AWS account with Administrator access
- AWS CLI installed and configured (`aws configure`)
- Node.js ≥ 18 installed locally

---

## Step 1 – Create DynamoDB Table

### Using AWS Console

1. Go to **DynamoDB → Tables → Create table**
2. Fill in:
   - **Table name:** `Notes`
   - **Partition key:** `noteId` (type: **String**)
   - Leave sort key **empty**
3. **Table settings:** Customize settings
   - **Read/write capacity:** On-demand (PAY_PER_REQUEST)
4. Click **Create table**

### Using AWS CLI

```bash
aws dynamodb create-table \
  --table-name Notes \
  --attribute-definitions AttributeName=noteId,AttributeType=S \
  --key-schema AttributeName=noteId,KeyType=HASH \
  --billing-mode PAY_PER_REQUEST \
  --region us-east-1
```

---

## Step 2 – Create S3 Bucket for Attachments

### Using AWS Console

1. Go to **S3 → Create bucket**
2. **Bucket name:** `smart-notes-attachments` *(must be globally unique — append your account ID)*
3. **Region:** `us-east-1` (same as Lambda)
4. **Block Public Access:** Uncheck "Block all public access" (needed for public file URLs)
5. Acknowledge the warning and click **Create bucket**
6. Go to the bucket → **Permissions → CORS** and add:

```json
[
  {
    "AllowedHeaders": ["*"],
    "AllowedMethods": ["GET", "PUT", "POST", "DELETE"],
    "AllowedOrigins": ["*"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3000
  }
]
```

7. Go to **Permissions → Bucket Policy** and add:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "PublicReadGetObject",
      "Effect": "Allow",
      "Principal": "*",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::smart-notes-attachments/*"
    }
  ]
}
```

> **Production tip:** Restrict `AllowedOrigins` to your app's domain and consider using CloudFront.

---

## Step 3 – Create IAM Role for Lambda

### Using AWS Console

1. Go to **IAM → Roles → Create role**
2. **Trusted entity:** AWS service → Lambda
3. Attach these policies:
   - `AWSLambdaBasicExecutionRole` (CloudWatch Logs)
4. Click **Create role** with name: `SmartNotesLambdaRole`
5. After creation, go to **Add permissions → Create inline policy**
6. Use the JSON editor:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "DynamoDBAccess",
      "Effect": "Allow",
      "Action": [
        "dynamodb:GetItem",
        "dynamodb:PutItem",
        "dynamodb:UpdateItem",
        "dynamodb:DeleteItem",
        "dynamodb:Scan",
        "dynamodb:Query"
      ],
      "Resource": "arn:aws:dynamodb:us-east-1:*:table/Notes"
    },
    {
      "Sid": "S3Access",
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:GetObject",
        "s3:DeleteObject"
      ],
      "Resource": "arn:aws:s3:::smart-notes-attachments/*"
    }
  ]
}
```

7. Name the policy: `SmartNotesLambdaPolicy`

---

## Step 4 – Deploy Lambda Functions

Do this for each of the 7 Lambda functions:
`createNote`, `getAllNotes`, `getNoteById`, `updateNote`, `deleteNote`, `uploadFile`, `searchNotes`

### 4a. Install dependencies & ZIP

```bash
cd lambda
npm install

# ZIP each function (example for createNote)
zip createNote.zip createNote.js node_modules/ -r

# Repeat for each function:
zip getAllNotes.zip  getAllNotes.js  node_modules/ -r
zip getNoteById.zip getNoteById.js node_modules/ -r
zip updateNote.zip  updateNote.js  node_modules/ -r
zip deleteNote.zip  deleteNote.js  node_modules/ -r
zip uploadFile.zip  uploadFile.js  node_modules/ -r
zip searchNotes.zip searchNotes.js node_modules/ -r
```

### 4b. Create Lambda functions (Console)

For **each** function:

1. Go to **Lambda → Create function**
2. **Author from scratch**
3. **Function name:** e.g. `smart-notes-createNote`
4. **Runtime:** Node.js 20.x
5. **Architecture:** x86_64
6. **Execution role:** Use existing → `SmartNotesLambdaRole`
7. Click **Create function**
8. In the **Code** tab → **Upload from** → `.zip file`
9. Upload the corresponding ZIP
10. **Handler:** `createNote.handler` *(match file/export name)*
11. Go to **Configuration → Environment variables → Edit**, add:

| Key | Value |
|---|---|
| `DYNAMODB_TABLE` | `Notes` |
| `S3_BUCKET` | `smart-notes-attachments` |
| `AWS_REGION` | `us-east-1` |

12. **Timeout:** Set to `15` seconds
13. **Memory:** `256 MB` (512 MB for searchNotes if you have many notes)
14. Click **Save**

> **Note:** Since the Lambda files use ES Module syntax (`import`/`export`), add `"type": "module"` to a `package.json` inside each ZIP, or rename files to `.mjs`.

### Alternative: Use AWS CLI

```bash
aws lambda create-function \
  --function-name smart-notes-createNote \
  --runtime nodejs20.x \
  --handler createNote.handler \
  --role arn:aws:iam::<ACCOUNT_ID>:role/SmartNotesLambdaRole \
  --zip-file fileb://createNote.zip \
  --environment "Variables={DYNAMODB_TABLE=Notes,S3_BUCKET=smart-notes-attachments}" \
  --timeout 15 \
  --memory-size 256 \
  --region us-east-1
```

---

## Step 5 – Create API Gateway

### Using AWS Console

1. Go to **API Gateway → Create API**
2. Choose **REST API** → **Build**
3. **Protocol:** REST, **Create:** New API
4. **API name:** `SmartNotesAPI`
5. **Endpoint type:** Regional
6. Click **Create API**

### 5a – Create Resources & Methods

You need these resource paths:

```
/notes          GET, POST
/notes/search   GET
/notes/{id}     GET, PUT, DELETE
/upload         POST
```

#### Create `/notes` resource

1. Click **Actions → Create Resource**
2. **Resource name:** `notes`, **Resource path:** `/notes`
3. ✅ Enable API Gateway CORS
4. Click **Create Resource**
5. Select `/notes` → **Actions → Create Method → GET**
   - Integration type: **Lambda Function**
   - Lambda function: `smart-notes-getAllNotes`
   - ✅ Use Lambda Proxy Integration
   - Click **Save**
6. Repeat for `POST` → `smart-notes-createNote`

#### Create `/notes/search` resource

1. Select `/notes` → **Actions → Create Resource**
2. **Resource name:** `search`, path: `search`
3. Select `/notes/search` → **Create Method → GET** → `smart-notes-searchNotes`

#### Create `/notes/{id}` resource

1. Select `/notes` → **Actions → Create Resource**
2. **Resource name:** `{id}`, path: `{id}`, ✅ Configure as proxy: NO
3. Create methods:
   - `GET` → `smart-notes-getNoteById`
   - `PUT` → `smart-notes-updateNote`
   - `DELETE` → `smart-notes-deleteNote`

#### Create `/upload` resource

1. Select root `/` → **Actions → Create Resource**
2. **Resource name:** `upload`, path: `upload`
3. Create method: `POST` → `smart-notes-uploadFile`

### 5b – Enable CORS on all resources

For each resource (`/notes`, `/notes/search`, `/notes/{id}`, `/upload`):

1. Select the resource
2. **Actions → Enable CORS**
3. **Access-Control-Allow-Origin:** `'*'`
4. **Access-Control-Allow-Headers:** `'Content-Type,Authorization'`
5. Click **Enable CORS and replace existing CORS headers**

### 5c – Deploy the API

1. **Actions → Deploy API**
2. **Deployment stage:** `[New Stage]`
3. **Stage name:** `prod`
4. Click **Deploy**
5. **Copy the Invoke URL** – looks like:
   ```
   https://abc123.execute-api.us-east-1.amazonaws.com/prod
   ```

---

## Step 6 – Configure Frontend

1. Open `frontend/.env`
2. Set:
   ```env
   REACT_APP_API_BASE_URL=https://abc123.execute-api.us-east-1.amazonaws.com/prod
   ```
3. Build the app:
   ```bash
   cd frontend
   npm install
   npm run build
   ```

---

## Step 7 – Host Frontend on S3

### Create frontend S3 bucket

```bash
aws s3 mb s3://smart-notes-web-<your-account-id> --region us-east-1
```

### Enable static website hosting

```bash
aws s3 website s3://smart-notes-web-<your-account-id> \
  --index-document index.html \
  --error-document index.html
```

### Set bucket policy (public read)

Create `website-policy.json`:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "PublicRead",
      "Effect": "Allow",
      "Principal": "*",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::smart-notes-web-<your-account-id>/*"
    }
  ]
}
```

Apply:

```bash
aws s3api put-bucket-policy \
  --bucket smart-notes-web-<your-account-id> \
  --policy file://website-policy.json
```

### Upload build files

```bash
aws s3 sync frontend/build/ s3://smart-notes-web-<your-account-id> \
  --delete \
  --cache-control "max-age=31536000" \
  --exclude "*.html" \
  --exclude "*.json"

# HTML and JSON files: no-cache for updates
aws s3 sync frontend/build/ s3://smart-notes-web-<your-account-id> \
  --delete \
  --cache-control "no-cache" \
  --include "*.html" \
  --include "*.json"
```

### Your app URL

```
http://smart-notes-web-<your-account-id>.s3-website-us-east-1.amazonaws.com
```

> **Production tip:** Use **CloudFront** in front of S3 for HTTPS, custom domain, and CDN caching.

---

## Step 8 – Seed Test Data (Optional)

```bash
# Install AWS SDK locally
npm install -g @aws-sdk/client-dynamodb

# Use AWS CLI to batch write items from sample-test-data.json
aws dynamodb batch-write-item \
  --request-items file://docs/batch-write.json \
  --region us-east-1
```

Or use the AWS Console → DynamoDB → **Explore table items → Create item**.

---

## Verification Checklist

- [ ] DynamoDB table `Notes` exists
- [ ] S3 bucket `smart-notes-attachments` has CORS enabled
- [ ] S3 bucket has public read bucket policy
- [ ] All 7 Lambda functions deployed with correct handlers
- [ ] Lambda functions have correct environment variables
- [ ] API Gateway deployed to `prod` stage
- [ ] CORS enabled on all API routes
- [ ] Frontend `.env` has correct `REACT_APP_API_BASE_URL`
- [ ] `npm run build` completes without errors
- [ ] Frontend deployed to S3 static hosting
- [ ] App loads in browser
- [ ] Can create, view, edit, and delete a note
- [ ] File upload works end-to-end

---

## Troubleshooting

### CORS Error in Browser

- Ensure `OPTIONS` method is allowed in API Gateway
- Re-deploy the API after enabling CORS
- Check Lambda returns CORS headers in every response

### Lambda Timeout

- Increase timeout to 30 seconds
- Check CloudWatch Logs: **Lambda → Monitor → View CloudWatch logs**

### DynamoDB Access Denied

- Verify IAM role has `dynamodb:*` on the `Notes` table ARN
- Check Lambda's execution role in Configuration → Permissions

### File Upload Fails

- Verify S3 CORS configuration includes `PUT` method
- Pre-signed URL expires in 5 minutes – retry if expired
- Check `contentType` matches the file's actual MIME type

### React Build Error

- Run `npm install` before `npm run build`
- Ensure `.env` file exists (not just `.env.example`)
