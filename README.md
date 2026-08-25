# 💻 AI-Powered AWS Cloud Cost Optimization Assistant (AI FinOps Assistant)

An advanced, enterprise-grade **AWS Cloud Cost Optimization & FinOps Audit Assistant**. This system combines a **Java Spring Boot backend**, a custom-designed **React dashboard**, and **local Llama3 GenAI models** (via Ollama) to securely scan AWS accounts, analyze resource utilization, detect waste, and generate interactive, PDF-exportable savings plans.

> [!NOTE]
> 📖 **API Developer Docs**: Detailed REST API specifications can be found in [API_DOCUMENTATION.md](file:///c:/Users/K.Bhargav%20Reddy/Desktop/New%20Project/AI-Powered%20AWS%20Cloud%20Cost%20Optimization%20Assistant/API_DOCUMENTATION.md).
> 
> 🌐 **Cloud Deployment Guide**: For step-by-step instructions to deploy online via **Render (1-Click)**, **Railway**, **AWS (App Runner / EC2)**, **Vercel**, or **Docker Compose**, check out [DEPLOYMENT_GUIDE.md](file:///c:/Users/K.Bhargav%20Reddy/Desktop/New%20Project/AI-Powered%20AWS%20Cloud%20Cost%20Optimization%20Assistant/DEPLOYMENT_GUIDE.md).

---

## 🎨 Visual Showcase & Screenshot Gallery

Below is a walkthrough of the production-ready interactive dashboard showing the different screens and capabilities of the assistant:

### 📊 1. Core FinOps Dashboard (Multi-Currency Support)
The central analytics interface displays real-time key performance indicators (KPIs), dynamic SVG trend charts, and resource breakdown structures. It supports a global currency toggle between **USD ($)** and **INR (₹)** at a conversion rate of `1 USD = 83 INR`, adjusting both currency symbols, numbering formats, and SVG chart coordinates dynamically.

| USD ($) Mode Dashboard | INR (₹) Mode Dashboard |
|---|---|
| ![USD Dashboard](images/dashboard.png) | ![INR Dashboard](images/1%20(1).png) |
| *Visualizing optimization indicators, monthly cost trends, and active saving suggestions in USD.* | *The dashboard scaled instantly to INR using the Indian Numbering System (`en-IN`) formatting.* |

---

### 🔑 2. AWS Credential Manager & Account Scanner
Users can configure and manage AWS accounts securely. The system supports live AWS scanning via AWS SDK v2, as well as a **High-Fidelity Simulation Mode** to demo the application's full analysis engine offline without needing active AWS keys.

![AWS Credentials Scanner](images/1%20(2).png)
*AWS credentials management portal. Credentials are encrypted at rest using AES-128 column-level encryption.*

---

### 💡 3. Actionable Cost Saving Recommendations
The scanner executes professional rules-based audits to identify underutilized assets (e.g. idle EC2s, unused RDS databases, orphan EBS volumes, unattached Elastic IPs). The recommendation screen details specific IDs, potential monthly savings, and provides a **"Simulate Fix"** utility that applies optimizations in-memory to immediately update the dashboard.

![Cost Recommendations Screen](images/1%20(3).png)
*The rules-based savings recommendations interface with active cards showing resources, potential savings, and fix actions.*

---

### 🗃️ 4. Resource Utilization Inventory
A detailed resource table inventories every scanned asset across EC2, RDS, EBS, S3, and EIP categories. Users can search and filter through resources to drill down into utilization metrics like CPU percentage and active database connection logs.

![Resource Utilization Table](images/1%20(4).png)
*Full tabular inventory showing instance types, sizes, regions, and specific utilization metrics.*

---

### 💬 5. RAG-Powered FinOps Chatbot Panel
An interactive chat assistant that reads the database's scanned resource inventory and active cost recommendations to answer domain-specific questions in real-time, providing immediate cost insights.

![FinOps AI Chatbot](images/1%20(5).png)
*AI chat agent answering optimization queries (e.g., EBS/S3 savings) utilizing Ollama Llama3 or a robust local fallback.*

---

### 📄 6. PDF Report Generator & Download Portal
The system programmatically compiles audit metadata, resource inventory lists, executive GenAI summaries, and savings checklists into a professional PDF document. Reports are compiled via OpenPDF and stored as secure BLOBs in the database for client retrieval.

![PDF Report Generation](images/1%20(6).png)
*List of generated audit reports with a one-click PDF download interface.*

---

## 🏗️ Technical Architecture & Implementation Flow

```text
               +----------------------------------------+
               |          React Dashboard (UI)          |
               |  - Multi-Currency (USD/INR) Selector   |
               |  - Custom SVG Charts & Gauges          |
               |  - RAG-like FinOps Chatbot Panel       |
               +-------------------+--------------------+
                                   |
                                   v (REST API + JWT Security)
               +-------------------+--------------------+
               |           Spring Boot Web API          |
               |  - Spring Security & JWT Filter        |
               |  - AES AWS Credentials encryptor       |
               |  - Periodic Scanner & Rules Engine     |
               |  - GenAI Auditor (Ollama / Fallback)   |
               |  - OpenPDF Report compiler             |
               +----+--------------+--------------+-----+
                     |              |              |
                     v              v              v
                [AWS SDK]     [PostgreSQL/H2]  [Ollama API]
                     |              |              |
                     v              v              v
               AWS Resources   Resource Data     Llama3
               (EC2/RDS/S3)    Inventory/Rules  (Local LLM)
```

### 🔄 End-to-End Implementation Flow

1. **Authentication & Token Issuance:**
   - The user signs up and logs in via the UI.
   - The backend `AuthController` validates credentials, hashes passwords via `BCryptPasswordEncoder`, and returns a signed **JWT (JSON Web Token)**.
   - Subsequent client requests include the JWT in the `Authorization: Bearer <token>` header.

2. **AWS Credential Ingestion & AES Encryption:**
   - When the user registers an AWS Account, their Access Key and Secret Key are encrypted in the Java layer (`EncryptionService` utilizing `AES-128 ECB`) using a secure backend symmetric key (`FinOpsSecretKeyAWS`) before being stored in the database.
   - This ensures that if the database is ever compromised, the cloud credentials remain fully protected.

3. **Cloud Scans & Optimization Rules Execution:**
   - The user triggers a manual scan or the system runs its periodic schedule.
   - `ScannerService` retrieves the account, decrypts the keys in-memory, and initializes the **AWS SDK v2 Client**.
   - If **Simulation Mode** is enabled, the system redirects to `MockAWSScanner`, generating highly realistic resource waste data.
   - The resource inventory is passed to `RulesEvaluator`, which checks utilization profiles against FinOps thresholds:
     - **EC2 Idle Rule:** CPU Utilization average `< 10%`.
     - **RDS Idle Rule:** Database Active Connections `= 0`.
     - **EBS Orphan Rule:** Volume attachment state is `unattached`.
     - **Elastic IP Waste Rule:** Allocation state is `unassociated`.
     - **S3 Glacier Tiering Rule:** Large buckets containing files older than `90 days` without lifecycle rules.
   - Discovered waste instances are persisted as `Recommendation` and `Resource` records linked to the user's account.

4. **GenAI Auditing & Context-Injected Chat:**
   - The backend compiles the current resource inventory and savings parameters into a formatted prompt.
   - It issues a POST request to Ollama's `llama3` service to generate a detailed **Executive Cost Audit**. If Ollama is offline, a **Heuristic Fallback Engine** extracts text summaries, risk breakdowns, and a 30-60-90 day deployment roadmap using rules-based templates.
   - The chatbot uses a RAG (Retrieval-Augmented Generation) pattern. When the user asks a question, the database inventory is queried, formatted as a system context, and injected into the LLM system prompt so the assistant responds with accurate, domain-specific numbers.

5. **PDF Generation & BLOB Storage:**
   - When the user requests a PDF, `PdfReportService` creates an in-memory document using **OpenPDF**.
   - It outputs headers, styled tables, cost charts, and the GenAI audit.
   - The compiled PDF bytes are saved as a BLOB in the database's `Report` table, allowing secure, stateless retrieval by the client.

---

## 🚀 Key Features

* **Multi-Currency (USD/INR) Converter:** Dynamic rendering of all values and SVG charts using proper regional currency delimiters (e.g. `₹1,50,000` vs `$150,000`).
* **Security & Encryption:** BCrypt password hashing, stateful JWT session filtering, and AES-128 column-level credential masking.
* **Double-Fallback Intelligence:** Full operability without AWS access keys (High-Fidelity Mock Scanner) and without active LLM endpoints (Heuristic FinOps Context Resolver).
* **Simulated Fixes:** Interactive capability to "resolve" recommendations on the fly, immediately updating dashboard balances and analytics curves.
* **Comprehensive Logging & Auditing:** Automated reports list date-stamped savings with PDF compilation and database retention.

---

## ⚙️ Setup & Run Instructions

### Prerequisites
* **Java JDK 21** or higher.
* **Node.js** (v18+) & **npm**.
* **Ollama** (Optional, to run local Llama3).

---

### ⚡ Quick Start (Windows)
Double-click the `run.cmd` script in the root folder. This batch script starts both the backend and frontend in individual consoles:
* **React Dashboard:** `http://localhost:5173/#/login`
* **Spring Boot API:** `http://localhost:8080`
* **H2 Database Console:** `http://localhost:8080/h2-console`
  * *JDBC URL:* `jdbc:h2:file:./data/cloudcost_db`
  * *Username:* `sa`
  * *Password:* `password`

---

### 🔧 Manual Commands

#### 1. Start the Backend
Open a terminal in the `backend/` directory:
```powershell
# Clean and compile dependencies using the local Maven script
.\build.cmd clean compile

# Run the Spring Boot Application
.\build.cmd spring-boot:run
```

#### 2. Start the Frontend
Open a terminal in the `frontend/` directory:
```bash
# Install dependencies
npm install

# Start Vite Development Server
npm run dev
```

---

## 🔒 Security Configuration & API Keys

The application contains default keys configured for local testing:
* **JWT Signing Secret Key:** `9Y3sB8wP2mQ5zK8vR4tN7xJ2yC5wG9uI2oP5aS7dF8gH9jK3lZ2xX1cV2bN3mQ4` (Defined in `application.properties`).
* **AES-128 Symmetric Key:** `FinOpsSecretKeyAWS` (Used by `EncryptionService` to securely encrypt credentials in the database).
* **AWS IAM Access Policy (Live Runs):** If scanning real AWS accounts, create an IAM user with the following minimal policy:
  ```json
  {
      "Version": "2012-10-17",
      "Statement": [
          {
              "Effect": "Allow",
              "Action": [
                  "ec2:DescribeInstances",
                  "ec2:DescribeVolumes",
                  "ec2:DescribeAddresses",
                  "rds:DescribeDBInstances",
                  "s3:ListAllMyBuckets",
                  "s3:GetBucketLocation",
                  "s3:GetLifecycleConfiguration"
              ],
              "Resource": "*"
          }
      ]
  }
  ```
* **Ollama Endpoint:** Configured to look for Ollama at `http://localhost:11434`. Ensure `llama3` is pulled:
  ```bash
  ollama pull llama3
  ```

---

## 📂 Project Exclude Policy (`.gitignore`)

### Root `.gitignore`
Protects temporary directories, dependencies, and environment files from being committed:
```text
# Dependency directories
node_modules/
.maven/

# Build outputs
target/
dist/
build/
out/
bin/

# Databases
backend/data/
*.db

# OS Files
.DS_Store
Thumbs.db

# Logs
*.log
*.log.*
null

# IDE and Editor configs
.idea/
.vscode/
*.suo
*.ntvs*
*.njsproj
*.sln
*.sw?
.classpath
.project
.settings/
.nb-gradle/
*.iml
```

### Backend `.gitignore`
Specifically ignores Spring Boot target targets and local DB storage:
```text
# Build files
target/

# Local databases
data/

# IDE files
.idea/
.settings/
.project
.classpath
*.iml
```

### Frontend `.gitignore`
Excludes Vite distribution files and package manager caches:
```text
# Logs
logs
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*
pnpm-debug.log*
lerna-debug.log*

node_modules
dist
dist-ssr
*.local

# Editor directories and files
.vscode/*
!.vscode/extensions.json
.idea
.DS_Store
*.suo
*.ntvs*
*.njsproj
*.sln
*.sw?
```

---

## 💬 FinOps & Portfolio Interview Questions & Answers

Here are typical technical questions asked during architecture and FinOps reviews, mapped to how they are resolved in this codebase:

### Q1: How is AWS credential security handled at rest in the database?
**Answer:** In professional environments, storing cloud credentials as plaintext is a severe security violation. In this application, I implemented **AES-128 column-level encryption** in the database layer. When a user connects their AWS account, the `EncryptionService` encrypts the `accessKey` and `secretKey` fields using a secure key configured on the server. They are stored as encrypted bytes in the database and only decrypted in-memory during active resource scans. They are never returned in JSON responses or written to system log files.

### Q2: What is the benefit of implementing a Simulator/Mock Scanner in a FinOps dashboard?
**Answer:** During interviews, live evaluations, or offline demos, setting up real cloud credentials is often blocked by security compliance or lack of live AWS accounts. The **High-Fidelity Simulator** ensures that the application is fully functional out-of-the-box. It generates realistic underutilized asset topologies (such as EC2 instances with `<2.5%` CPU, idle RDS engines, and orphaned EBS volumes) that feed directly into the rules engine, GenAI audit planner, interactive charts, and PDF generator.

### Q3: Explain how the RAG-based context injection works for the FinOps Chatbot.
**Answer:** The chatbot leverages a RAG-like (Retrieval-Augmented Generation) design. Instead of sending an uncontextualized prompt to the LLM, the backend `ChatService`:
1. Queries the database to retrieve the latest scanned resources and active recommendations for the user's account.
2. Serializes this structure into a detailed text summary (e.g. total EC2s, unused EBS disk capacities, potential monthly savings).
3. Injects this summary into the system instructions as contextual background.
4. Appends the user's question and sends the combined prompt to Ollama. This forces the LLM to reply with accurate numerical data specific to the user's scanned resources.

### Q4: How is the multi-currency conversion system built, and does it support scaling charts?
**Answer:** The React frontend manages currency state globally via a React Context/State hook. We created a utility `formatPrice(usdValue)` that:
- Returns the standard formatted USD string (e.g., `$1,200`) when `USD` is active.
- Multiplies the value by `83`, and uses the Indian Numbering System (`en-IN`) formatting with the `₹` prefix (e.g., `₹99,600`) when `INR` is active.
- The custom SVG charts receive scaled values, ensuring that coordinates, grids, and axes align correctly with the active currency without needing to reload data from the backend.

### Q5: What database design considerations were made for portable demonstration?
**Answer:** I configured a file-based **H2 Database Engine** with the connection string `jdbc:h2:file:./data/cloudcost_db`. Unlike standard in-memory H2 configurations, which wipe the database clean on server restarts, the file-based configuration preserves user registrations, encrypted AWS account attachments, scan inventories, and PDF binaries. This combines the zero-setup advantage of H2 with the database durability required for a multi-session portfolio demonstration.

### Q6: Why did you choose OpenPDF over other PDF generation libraries?
**Answer:** OpenPDF is an open-source, LGPL-licensed fork of iText, making it free from the restrictive commercial licensing rules of modern iText versions. It allows programmatic document structure creation, including custom headers, tables, colored cell formatting, and paragraph alignments. In this project, reports are compiled in-memory as byte arrays and stored directly in database BLOB columns to maintain a stateless backend.

### Q7: If Ollama is offline or the user's machine cannot run Llama3, how does the system adapt?
**Answer:** The application implements a **Double-Fallback Architecture**. In `AuditService` and `ChatService`, if the connection to the Ollama endpoint fails, the code catches the exception and routes the request to a local **Heuristic FinOps Context Resolver**. This parser evaluates the scanned resources database records and generates structured markdown text (including executive summaries, risk rankings, and a 30-60-90 day savings action plan) dynamically, ensuring zero downtime.

### Q8: What AWS metrics are evaluated to flag underutilized EC2 and RDS resources?
**Answer:** For EC2 instances, the scanner evaluates the CPU utilization average over the scanning period (flagging instances with `< 10%` CPU as candidates for resizing or termination). For RDS instances, it checks for active client connections (flagging databases with `0` active connections as idle). Additionally, EBS volumes with a state of `unattached` and Elastic IPs with `unassociated` statuses are instantly categorized as high-priority waste.

### Q9: How does the "Simulate Fix" feature work on the frontend and backend?
**Answer:** When a user clicks "Simulate Fix" in the UI:
1. The frontend initiates a POST request to `/api/recommendations/{id}/apply`.
2. The backend updates the recommendation state to `APPLIED` and adjusts the associated resource metrics.
3. The dashboard recalculates total active waste, updates the gauge efficiency pointer, and displays a success notification.
4. The resolved recommendation card smoothly fades out from the UI list.

### Q10: How does the JWT authentication filter work on protected API endpoints?
**Answer:** Every incoming request passes through the `JwtAuthenticationFilter` registered in Spring Security's filter chain. The filter extracts the JWT token from the `Authorization` header, decodes the signature using the server's secret key, validates the expiration timestamp, and extracts the username. It then establishes the `UsernamePasswordAuthenticationToken` in the `SecurityContextHolder`, allowing downstream controllers to securely reference the authenticated user.
