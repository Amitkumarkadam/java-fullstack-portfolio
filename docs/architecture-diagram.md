# Architecture Diagram – Smart Notes

## System Architecture

```mermaid
graph TB
    User["👤 User<br/>(Browser)"]

    subgraph "Frontend (S3 Static Hosting)"
        React["⚛️ React SPA<br/>Material UI · React Router"]
    end

    subgraph "API Layer"
        APIGW["🌐 API Gateway<br/>REST API · CORS Enabled"]
    end

    subgraph "Compute (Lambda – Node.js 20)"
        L1["λ createNote"]
        L2["λ getAllNotes"]
        L3["λ getNoteById"]
        L4["λ updateNote"]
        L5["λ deleteNote"]
        L6["λ uploadFile"]
        L7["λ searchNotes"]
    end

    subgraph "Storage"
        DDB["🗄️ DynamoDB<br/>Notes Table<br/>(On-Demand)"]
        S3A["🪣 S3 Bucket<br/>smart-notes-attachments"]
        S3W["🪣 S3 Bucket<br/>smart-notes-web<br/>(Static Hosting)"]
    end

    subgraph "Security"
        IAM["🔐 IAM Role<br/>Lambda Execution Role"]
    end

    User -->|"HTTPS"| React
    React -->|"Hosted from"| S3W
    React -->|"REST API calls via Axios"| APIGW
    APIGW --> L1 & L2 & L3 & L4 & L5 & L6 & L7
    L1 & L2 & L3 & L4 & L5 & L7 -->|"CRUD"| DDB
    L5 -->|"DeleteObject"| S3A
    L6 -->|"GetSignedUrl"| S3A
    React -->|"PUT (pre-signed URL)"| S3A
    IAM -->|"grants access"| L1 & L2 & L3 & L4 & L5 & L6 & L7
```

---

## Data Flow Diagrams

### Create Note with Attachment

```mermaid
sequenceDiagram
    participant B as Browser
    participant AG as API Gateway
    participant LU as uploadFile λ
    participant LC as createNote λ
    participant S3 as S3 Bucket
    participant DB as DynamoDB

    B->>AG: POST /upload {fileName, contentType}
    AG->>LU: invoke
    LU->>S3: getSignedUrl (PutObject, 5min TTL)
    LU-->>B: {uploadUrl, fileUrl}

    B->>S3: PUT file (pre-signed URL, direct)
    S3-->>B: 200 OK

    B->>AG: POST /notes {title, content, ..., attachmentUrl: fileUrl}
    AG->>LC: invoke
    LC->>DB: PutItem
    DB-->>LC: OK
    LC-->>B: 201 + note object
```

### Delete Note

```mermaid
sequenceDiagram
    participant B as Browser
    participant AG as API Gateway
    participant LD as deleteNote λ
    participant DB as DynamoDB
    participant S3 as S3 Bucket

    B->>AG: DELETE /notes/{id}
    AG->>LD: invoke
    LD->>DB: GetItem (fetch attachmentUrl)
    DB-->>LD: note item
    LD->>DB: DeleteItem
    DB-->>LD: OK
    LD->>S3: DeleteObject (best-effort)
    S3-->>LD: OK
    LD-->>B: 200 {message: "deleted"}
```

---

## Component Architecture

```mermaid
graph TD
    App["App.js<br/>(Theme · Router · Notifications)"]

    App --> Navbar
    App --> Dashboard
    App --> CreateNote
    App --> NoteDetails
    App --> EditNote

    Dashboard --> NoteCard
    Dashboard --> SearchBar
    Dashboard --> Loader
    Dashboard --> ConfirmDialog

    CreateNote --> TagInput
    CreateNote --> api.js

    EditNote --> TagInput
    EditNote --> api.js

    NoteDetails --> ConfirmDialog
    NoteDetails --> api.js

    api.js -->|"Axios"| APIGW["API Gateway"]
```

---

## AWS Resource Map

| Resource | Name | Purpose |
|---|---|---|
| DynamoDB Table | `Notes` | Primary note storage |
| S3 Bucket | `smart-notes-attachments` | File/image attachments |
| S3 Bucket | `smart-notes-web` | React SPA static hosting |
| Lambda | `smart-notes-createNote` | POST /notes |
| Lambda | `smart-notes-getAllNotes` | GET /notes |
| Lambda | `smart-notes-getNoteById` | GET /notes/{id} |
| Lambda | `smart-notes-updateNote` | PUT /notes/{id} |
| Lambda | `smart-notes-deleteNote` | DELETE /notes/{id} |
| Lambda | `smart-notes-uploadFile` | POST /upload |
| Lambda | `smart-notes-searchNotes` | GET /notes/search |
| API Gateway | `SmartNotesAPI` | REST API + CORS |
| IAM Role | `SmartNotesLambdaRole` | Lambda execution role |
