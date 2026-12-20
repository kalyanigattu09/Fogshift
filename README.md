# FogShift

> **Fog does not create staff shortages. It creates illegal rosters when managers patch shifts manually at 7 AM. FogShift repairs the roster in seconds and proves that the new roster is legal.**

FogShift is an automated shift-recovery system for hospitals and factories. When winter fog delays several employees, it rebuilds the duty roster while respecting rest hours (min 8h), maximum shift length (max 8h), role coverage, and senior-staff requirements—and explains every change in plain language.

## Architecture

- **Frontend:** React + Vite + TypeScript + Tailwind CSS (`frontend/`)
- **Backend:** Single AWS Lambda function (`backend/src/handler.ts`)
- **Storage:** Amazon DynamoDB single-table design (`FogShiftTable`)
- **Escalations:** Amazon SNS (`FogShiftEscalations`) when uncovered shifts remain
- **Local Demo Mode:** Runs 100% locally without AWS credentials when `VITE_API_URL` is unset

## Local Setup (No AWS Required)

1. Install dependencies:
   ```bash
   npm --prefix frontend install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
3. Open the local URL shown in your terminal. You will see the **Local Demo Mode** banner, 12 seeded employees, and 6 shifts.

## AWS Deployment (SAM CLI)

1. Build the backend:
   ```bash
   npm --prefix backend install
   npm run build:backend
   ```
2. Deploy with AWS SAM:
   ```bash
   cd backend
   sam deploy --guided
   ```
3. Seed the DynamoDB table (optional; the Lambda also auto-seeds on first request):
   ```bash
   TABLE_NAME=FogShiftTable AWS_REGION=us-east-1 npm run seed
   ```
4. Set `VITE_API_URL` in `frontend/.env` to your deployed API Gateway URL and build the frontend:
   ```bash
   npm run build
   ```
