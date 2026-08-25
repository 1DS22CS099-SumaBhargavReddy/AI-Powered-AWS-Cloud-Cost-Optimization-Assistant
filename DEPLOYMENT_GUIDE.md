# 🚀 Complete Cloud Deployment Guide: AI-Powered AWS Cloud Cost Optimization Assistant

This guide provides end-to-end instructions for deploying the **AI-Powered AWS Cloud Cost Optimization Assistant** to production cloud platforms.

---

## 🏗️ Deployment Architectures Overview

| Deployment Option | Platform | Best For | Estimated Setup Time | Cost Tier |
| :--- | :--- | :--- | :--- | :--- |
| **Option 1: 1-Click Docker (Recommended)** | **Render.com** | Easiest zero-config setup, automatic CI/CD on Git push | ~3 minutes | **Free / Starter Tier** |
| **Option 2: Cloud Container** | **Railway.app / Koyeb / Fly.io** | Fast Docker deployment with custom domains | ~3 minutes | **Free / Pay-as-you-go** |
| **Option 3: Native AWS Cloud** | **AWS App Runner / AWS EC2** | Running inside your AWS environment with native IAM | ~5-10 minutes | **AWS Free Tier / Low Cost** |
| **Option 4: Split Deployment** | **Vercel (UI) + Render (API)** | Global CDN for React UI + Dedicated Spring Boot API | ~5 minutes | **Free Tier** |
| **Option 5: Self-Hosted VPS** | **Docker Compose (EC2, DigitalOcean)** | Full infrastructure ownership and custom volumes | ~5 minutes | **$4 - $6 / mo** |

---

## 🌟 Option 1: Render.com (Recommended — 1-Click Unified Docker)

Render can build the multi-stage `Dockerfile` directly from your GitHub repository and host the full-stack assistant on a public HTTPS URL (e.g. `https://ai-finops-assistant.onrender.com`).

### 📋 Step-by-Step Instructions:

1. **Push your code to GitHub:**
   ```bash
   git add .
   git commit -m "Configure cloud deployment"
   git push origin main
   ```

2. **Log in to Render:**
   - Go to [dashboard.render.com](https://dashboard.render.com/) and sign in with your GitHub account.

3. **Deploy with Blueprint (Automatic):**
   - Click the **"New +"** button in the top navigation bar.
   - Select **"Blueprint"**.
   - Connect your GitHub repository: `1DS22CS099-SumaBhargavReddy/AI-Powered-AWS-Cloud-Cost-Optimization-Assistant`.
   - Render will automatically detect the [`render.yaml`](file:///c:/Users/K.Bhargav%20Reddy/Desktop/New%20Project/AI-Powered%20AWS%20Cloud%20Cost%20Optimization%20Assistant/render.yaml) file and configure the service.
   - Click **"Apply"** / **"Create Web Service"**.

4. **Alternative: Deploy as a Standard Web Service (Manual):**
   - Click **"New +"** -> **"Web Service"**.
   - Select your repository.
   - Set the following fields:
     - **Name:** `ai-finops-assistant`
     - **Runtime:** `Docker`
     - **Dockerfile Path:** `./Dockerfile`
     - **Instance Type:** `Free` or `Starter`
   - Under **Environment Variables**, add:
     - `PORT` = `8080`
     - `APP_JWT_SECRET` = `9Y3sB8wP2mQ5zK8vR4tN7xJ2yC5wG9uI2oP5aS7dF8gH9jK3lZ2xX1cV2bN3mQ4` *(or any 64-char string)*
     - `APP_ENCRYPTION_SECRET_KEY` = `FinOpsSecretKeyAWS` *(16-character key for AES-128)*
     - `APP_CORS_ALLOWED_ORIGINS` = `*`
   - Click **"Create Web Service"**.

5. **Access Your Live Assistant:**
   - Once the build succeeds, Render will give you a public URL: `https://<your-service-name>.onrender.com`.
   - Open the URL in your browser -> you will be greeted by the login screen!

---

## 🚆 Option 2: Railway.app (Instant Cloud Container)

1. Navigate to [railway.app](https://railway.app/) and sign in with GitHub.
2. Click **"New Project"** -> **"Deploy from GitHub repo"**.
3. Select your repository.
4. Railway will automatically detect the `Dockerfile` and start building.
5. Go to **Settings** -> **Networking** -> click **"Generate Domain"** to get a public URL (`https://...up.railway.app`).
6. Under **Variables**, add:
   - `PORT`: `8080`
   - `APP_JWT_SECRET`: *(your secret)*
   - `APP_ENCRYPTION_SECRET_KEY`: `FinOpsSecretKeyAWS`
   - `APP_CORS_ALLOWED_ORIGINS`: `*`

---

## ☁️ Option 3: Native AWS Cloud Deployment

Deploying directly to AWS aligns perfectly with the FinOps assistant's purpose.

### Method A: AWS App Runner (Serverless Managed Containers)
AWS App Runner is a fully managed service that makes it easy for developers to quickly deploy containerized web applications.

1. **Build and push image to Amazon ECR (Elastic Container Registry):**
   ```bash
   # Authenticate Docker to your AWS registry
   aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <aws_account_id>.dkr.ecr.us-east-1.amazonaws.com

   # Create repository
   aws ecr create-repository --repository-name ai-finops-assistant --region us-east-1

   # Build and tag
   docker build -t ai-finops-assistant .
   docker tag ai-finops-assistant:latest <aws_account_id>.dkr.ecr.us-east-1.amazonaws.com/ai-finops-assistant:latest

   # Push to ECR
   docker push <aws_account_id>.dkr.ecr.us-east-1.amazonaws.com/ai-finops-assistant:latest
   ```

2. **Create App Runner Service:**
   - In the **AWS Console**, search for **AWS App Runner**.
   - Click **"Create service"**.
   - Source: **Container registry** -> Select the ECR image `ai-finops-assistant:latest`.
   - Port: `8080`.
   - Environment variables: add `APP_JWT_SECRET`, `APP_ENCRYPTION_SECRET_KEY`, `APP_CORS_ALLOWED_ORIGINS=*`.
   - Click **"Create & Deploy"**.
   - App Runner provides a default HTTPS URL (e.g. `https://xxxxxx.us-east-1.awsapprunner.com`).

---

### Method B: AWS EC2 (t3.small / t3.micro with Docker)
1. Launch an **Ubuntu 22.04 LTS** EC2 instance.
2. In the Security Group, open inbound ports **80**, **443**, and **8080**.
3. SSH into the instance and run:
   ```bash
   sudo apt update && sudo apt install -y docker.io docker-compose git
   git clone https://github.com/1DS22CS099-SumaBhargavReddy/AI-Powered-AWS-Cloud-Cost-Optimization-Assistant.git
   cd AI-Powered-AWS-Cloud-Cost-Optimization-Assistant
   sudo docker-compose up -d --build
   ```
4. Access the assistant via `http://<EC2_PUBLIC_IP>:8080`.

---

## ⚡ Option 4: Split Architecture (Vercel Frontend + Render Backend)

If you prefer hosting the React frontend on Vercel's global edge network:

### 1. Deploy the Backend to Render or Railway:
- Deploy the Docker container and note down your backend URL (e.g., `https://finops-backend.onrender.com`).

### 2. Deploy Frontend to Vercel:
- Go to [vercel.com](https://vercel.com/) and click **"Add New Project"**.
- Import the GitHub repository.
- Set **Root Directory** to `frontend`.
- Framework Preset: **Vite**.
- Add Environment Variable:
  - **Key:** `VITE_API_BASE_URL`
  - **Value:** `https://finops-backend.onrender.com/api`
- Click **"Deploy"**.

---

## 🐳 Option 5: Self-Hosted Docker Compose

To run the application with full persistence anywhere with Docker:

```bash
# Clone the repository
git clone https://github.com/1DS22CS099-SumaBhargavReddy/AI-Powered-AWS-Cloud-Cost-Optimization-Assistant.git
cd AI-Powered-AWS-Cloud-Cost-Optimization-Assistant

# Start the application in detached mode
docker-compose up -d --build

# View logs
docker-compose logs -f
```

The application will be running at `http://localhost:8080`.

---

## 🔑 Environment Variables Reference

| Variable Name | Default Value | Description |
| :--- | :--- | :--- |
| `PORT` | `8080` | Server listening port (automatically set by cloud providers). |
| `SPRING_DATASOURCE_URL` | `jdbc:h2:file:./data/cloudcost_db;...` | Database JDBC URL (can point to PostgreSQL or MySQL). |
| `SPRING_DATASOURCE_USERNAME` | `sa` | Database user. |
| `SPRING_DATASOURCE_PASSWORD` | `password` | Database password. |
| `APP_JWT_SECRET` | `9Y3sB8wP2mQ5zK8vR4tN...` | Secret key for signing authentication JWT tokens. |
| `APP_ENCRYPTION_SECRET_KEY` | `FinOpsSecretKeyAWS` | 16-character AES symmetric key for encrypting AWS keys. |
| `APP_CORS_ALLOWED_ORIGINS` | `*` | Comma-separated list of allowed frontend origins or `*`. |
| `APP_OLLAMA_URL` | `http://localhost:11434` | Endpoint for Ollama LLM service (fallback mock used if offline). |
| `SPRING_H2_CONSOLE_ENABLED` | `true` | Set to `false` in production environments for extra security. |

---

## 🔒 Post-Deployment Checklist

- [ ] **Create Admin Account:** Register your primary user account via `/login` -> Register.
- [ ] **Connect AWS Credentials / Run Simulation:** Connect real AWS read-only IAM credentials or click **"Simulate Scan"** to preview the dashboard.
- [ ] **Verify PDF Export:** Navigate to the **Reports** tab and compile an executive FinOps audit PDF report.
- [ ] **Setup Custom Domain & SSL (Optional):** Attach your custom domain in Render/Vercel/AWS CloudFront.
