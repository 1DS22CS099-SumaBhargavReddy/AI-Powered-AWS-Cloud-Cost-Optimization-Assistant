# 📝 REST API Reference Manual (AI FinOps Assistant)

This reference outlines all endpoints exposed by the Spring Boot backend (`http://localhost:8080`), detailing methods, authentication guards, parameters, and request/response schemas.

---

## 🔒 Authentication Guidelines

All application endpoints (except for the Registration and Login endpoints under `/api/auth/**`) are secured by Spring Security.
Requests made to protected endpoints must include the JSON Web Token (JWT) in the `Authorization` request header:

```http
Authorization: Bearer <JWT_TOKEN>
```

---

## 📂 Endpoint Directory

| Component | HTTP Method | Endpoint Path | Auth Required | Description |
|---|---|---|---|---|
| **Auth** | `POST` | `/api/auth/register` | No | Creates a new user profile. |
| **Auth** | `POST` | `/api/auth/login` | No | Authenticates user, returns JWT and details. |
| **AWS** | `POST` | `/api/aws/connect` | Yes | Saves AES-encrypted AWS credentials & triggers scan. |
| **AWS** | `GET` | `/api/aws/accounts` | Yes | Retrieves list of AWS accounts for the user. |
| **AWS** | `POST` | `/api/aws/scan/{accountId}` | Yes | Triggers a fresh AWS API resource scan & cost check. |
| **AWS** | `GET` | `/api/aws/resources/{accountId}` | Yes | Queries scanned resources inventory. |
| **Chatbot** | `POST` | `/api/chatbot/query` | Yes | Sends a context-injected RAG prompt to Llama3. |
| **Recs** | `GET` | `/api/recommendations/{accountId}` | Yes | Lists all active savings recommendations. |
| **Recs** | `POST` | `/api/recommendations/apply/{id}` | Yes | Simulates resolving/fixing a recommendation. |
| **Recs** | `POST` | `/api/recommendations/ignore/{id}` | Yes | Ignores/archives a recommendation card. |
| **Recs** | `GET` | `/api/recommendations/audit/{accountId}` | Yes | Compiles LLM cost audit report in Markdown. |
| **Reports** | `POST` | `/api/reports/generate/{accountId}` | Yes | Creates and saves a new OpenPDF report BLOB. |
| **Reports** | `GET` | `/api/reports/history/{accountId}` | Yes | Lists metadata of historically generated reports. |
| **Reports** | `GET` | `/api/reports/download/{reportId}` | Yes | Downloads compiled binary PDF. |

---

## 👤 1. Authentication Services (`/api/auth`)

### 1.1 User Registration
* **Endpoint:** `POST /api/auth/register`
* **Request Payload (`RegisterRequest`):**
  ```json
  {
    "username": "finops_engineer",
    "email": "engineer@company.com",
    "password": "SecurePassword123"
  }
  ```
* **Success Response (`200 OK`):**
  ```text
  User registered successfully with ID: 1
  ```
* **Error Response (`400 Bad Request`):**
  ```text
  Username already exists.
  ```

### 1.2 User Login
* **Endpoint:** `POST /api/auth/login`
* **Request Payload (`AuthRequest`):**
  ```json
  {
    "username": "finops_engineer",
    "password": "SecurePassword123"
  }
  ```
* **Success Response (`200 OK` - `AuthResponse`):**
  ```json
  {
    "token": "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJmaW5vcHNfZW5naW5lZXIiLCJpYXQiOjE3MD...",
    "username": "finops_engineer",
    "role": "USER"
  }
  ```
* **Error Response (`401 Unauthorized`):**
  ```text
  Incorrect username or password
  ```

---

## ☁️ 2. AWS Resource Management (`/api/aws`)

### 2.1 Connect AWS Account
Stores AWS credentials (encrypted at rest using AES-128) and triggers an immediate scan.
* **Endpoint:** `POST /api/aws/connect`
* **Headers:** `Authorization: Bearer <JWT_TOKEN>`
* **Request Payload (`ConnectRequest`):**
  ```json
  {
    "accountName": "AWS-Staging-Sandbox",
    "region": "us-east-1",
    "accessKey": "AKIAIOSFODNN7EXAMPLE",
    "secretKey": "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
    "mock": true
  }
  ```
* **Success Response (`200 OK`):**
  ```json
  {
    "id": 1,
    "userId": 1,
    "accountName": "AWS-Staging-Sandbox",
    "region": "us-east-1",
    "accessKey": "c3BsdHMydW5zaGFyZWQy...",
    "secretKey": "bm90c2hhcmVkc2VjcmV0...",
    "mock": true
  }
  ```

### 2.2 Retrieve User Accounts
* **Endpoint:** `GET /api/aws/accounts`
* **Headers:** `Authorization: Bearer <JWT_TOKEN>`
* **Success Response (`200 OK`):**
  ```json
  [
    {
      "id": 1,
      "userId": 1,
      "accountName": "AWS-Staging-Sandbox",
      "region": "us-east-1",
      "mock": true
    }
  ]
  ```

### 2.3 Trigger Cloud Scan
Manually triggers an active scan on the AWS API or simulator, then runs optimization rules.
* **Endpoint:** `POST /api/aws/scan/{accountId}`
* **Headers:** `Authorization: Bearer <JWT_TOKEN>`
* **Success Response (`200 OK`):**
  ```text
  Successfully scanned 13 resources.
  ```

### 2.4 Query Resources Inventory
Returns raw resource listings.
* **Endpoint:** `GET /api/aws/resources/{accountId}`
* **Headers:** `Authorization: Bearer <JWT_TOKEN>`
* **Success Response (`200 OK`):**
  ```json
  [
    {
      "id": 10,
      "accountId": 1,
      "resourceId": "i-08a6b29cd103a81ff",
      "resourceType": "EC2",
      "name": "staging-payment-worker",
      "cost": 116.8,
      "status": "RUNNING",
      "cpuUtilization": 2.1,
      "dbConnections": null,
      "ebsAttached": true,
      "region": "us-east-1"
    }
  ]
  ```

---

## 💬 3. AI Chatbot Interface (`/api/chatbot`)

### 3.1 Contextual Chat Query
Evaluates user query using DB values injected inside the LLM prompt.
* **Endpoint:** `POST /api/chatbot/query`
* **Headers:** `Authorization: Bearer <JWT_TOKEN>`
* **Request Payload (`ChatRequest`):**
  ```json
  {
    "accountId": 1,
    "message": "Which EC2 is wasting the most budget?"
  }
  ```
* **Success Response (`200 OK` - `ChatResponse`):**
  ```json
  {
    "answer": "Based on the scan of 'AWS-Staging-Sandbox', the instance **staging-payment-worker** (i-08a6b29cd103a81ff) is wasting the most budget, with a cost of $116.80/month and average CPU utilization at only 2.1%."
  }
  ```

---

## 💡 4. Saving Recommendations (`/api/recommendations`)

### 4.1 Get Recommendations
* **Endpoint:** `GET /api/recommendations/{accountId}`
* **Headers:** `Authorization: Bearer <JWT_TOKEN>`
* **Success Response (`200 OK` - `RecommendationResponse`):**
  ```json
  {
    "totalSavings": 272.8,
    "recommendations": [
      {
        "id": 15,
        "accountId": 1,
        "resourceId": "i-08a6b29cd103a81ff",
        "resourceType": "EC2",
        "reason": "Idle EC2 (Avg CPU 2.1% < 10%)",
        "estimatedSavings": 116.8,
        "status": "ACTIVE",
        "severity": "HIGH",
        "recommendedAction": "Downsize instance size from m5.xlarge to t3.medium or shut down."
      }
    ]
  }
  ```

### 4.2 Simulate Fix / Apply Recommendation
* **Endpoint:** `POST /api/recommendations/apply/{recommendationId}`
* **Headers:** `Authorization: Bearer <JWT_TOKEN>`
* **Success Response (`200 OK`):**
  ```text
  Recommendation applied successfully (Simulated Cloud Optimization).
  ```

### 4.3 Ignore Recommendation
* **Endpoint:** `POST /api/recommendations/ignore/{recommendationId}`
* **Headers:** `Authorization: Bearer <JWT_TOKEN>`
* **Success Response (`200 OK`):**
  ```text
  Recommendation marked as ignored.
  ```

### 4.4 Get Markdown Executive Audit Report
Generates and returns LLM executive audit report in markdown formatting.
* **Endpoint:** `GET /api/recommendations/audit/{accountId}`
* **Headers:** `Authorization: Bearer <JWT_TOKEN>`
* **Success Response (`200 OK`):**
  ```markdown
  # AWS Cost Audit Report: AWS-Staging-Sandbox
  
  ## Executive Summary
  * Total Waste Identified: **$272.80**
  * Optimization Status: **Under-optimized (61%)**
  
  ## Action Plan
  1. Downsize idle EC2 instances (saves $116.80)
  2. Delete unattached EBS volumes (saves $45.00)
  ```

---

## 📄 5. Report Compiler (`/api/reports`)

### 5.1 Generate PDF Report
Compiles a report in-memory using OpenPDF, saving it to database BLOBs.
* **Endpoint:** `POST /api/reports/generate/{accountId}`
* **Headers:** `Authorization: Bearer <JWT_TOKEN>`
* **Success Response (`200 OK`):**
  ```json
  {
    "id": 5,
    "reportName": "AWS_Cost_Optimization_Report_20260623",
    "generatedAt": "2026-06-23T08:52:10",
    "estimatedSavings": 272.8,
    "totalResources": 13
  }
  ```

### 5.2 Retrieve Report History
Returns metadata checklist of reports generated (excluding raw PDF bytes).
* **Endpoint:** `GET /api/reports/history/{accountId}`
* **Headers:** `Authorization: Bearer <JWT_TOKEN>`
* **Success Response (`200 OK`):**
  ```json
  [
    {
      "id": 5,
      "reportName": "AWS_Cost_Optimization_Report_20260623",
      "generatedAt": "2026-06-23T08:52:10",
      "estimatedSavings": 272.8,
      "totalResources": 13
    }
  ]
  ```

### 5.3 Download Report PDF Binary
Serves the PDF compiled bytes as an attachment download.
* **Endpoint:** `GET /api/reports/download/{reportId}`
* **Headers:** `Authorization: Bearer <JWT_TOKEN>`
* **Success Response (`200 OK`):**
  * *Headers:* `Content-Type: application/pdf`, `Content-Disposition: attachment; filename="AWS_Cost_Optimization_Report_20260623.pdf"`
  * *Body:* Raw PDF File Binary Bytes.
