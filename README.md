# 🔥 HireFlow AI

> Event-driven AI Hiring Platform powered by Motia Workflows

An intelligent hiring automation system that orchestrates the entire recruitment pipeline using Motia's event-driven architecture. From application to final decision, every step is modeled as events and workflows.

## 🏗️ Architecture Overview

This project follows **Motia-first principles**:
- **Thin APIs**: All endpoints only emit events - no business logic
- **Event-Driven Workflows**: All business logic lives in Motia event steps
- **Multiple Workflow Reactions**: Same event triggers multiple parallel workflows
- **Conditional Branching**: Final decisions route candidates to different outcomes

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                           HIREFLOW AI - EVENT FLOW                              │
└─────────────────────────────────────────────────────────────────────────────────┘

POST /apply
    │
    ▼
┌───────────────────┐
│ CANDIDATE_APPLIED │ ──────────────────────────────────────────────────┐
└─────────┬─────────┘                                                    │
          │                                                              │
          ▼                                                              │
┌─────────────────┐                                                      │
│  Parse Resume   │ (AI)                                                 │
└────────┬────────┘                                                      │
         │                                                               │
         ▼                                                               │
┌─────────────────┐                                                      │
│  RESUME_PARSED  │                                                      │
└────────┬────────┘                                                      │
         │                                                               │
         ▼                                                               │
┌─────────────────┐                                                      │
│ Extract Skills  │ (AI)                                                 │
└────────┬────────┘                                                      │
         │                                                               │
         ▼                                                               │
┌───────────────────┐     ┌──────────────────────┐                       │
│ SKILLS_EXTRACTED  │────►│ Log Resume Processed │ (Multi-workflow)      │
└────────┬──────────┘     └──────────────────────┘                       │
         │                                                               │
         │ POST /interview/start                                         │
         │         │                                                     │
         ▼         ▼                                                     │
┌───────────────────┐                                                    │
│ INTERVIEW_STARTED │                                                    │
└─────────┬─────────┘                                                    │
          │                                                              │
          ▼                                                              │
┌──────────────────────┐                                                 │
│ Generate Questions   │ (AI)                                            │
└──────────┬───────────┘                                                 │
           │                                                             │
           ▼                                                             │
┌────────────────────┐                                                   │
│ QUESTION_GENERATED │                                                   │
└────────────────────┘                                                   │
                                                                         │
POST /interview/answer (for each question)                               │
           │                                                             │
           ▼                                                             │
┌──────────────────┐                                                     │
│ ANSWER_SUBMITTED │                                                     │
└────────┬─────────┘                                                     │
         │                                                               │
         ▼                                                               │
┌──────────────────┐                                                     │
│ Evaluate Answer  │ (AI)                                                │
└────────┬─────────┘                                                     │
         │                                                               │
         ▼                                                               │
┌──────────────────┐                                                     │
│ ANSWER_EVALUATED │ ──(if last question)──┐                             │
└──────────────────┘                       │                             │
                                           ▼                             │
                               ┌─────────────────────┐                   │
                               │ Generate Report     │ (AI)              │
                               └─────────┬───────────┘                   │
                                         │                               │
           ┌─────────────────────────────┼─────────────────────────────┐ │
           │                             │                             │ │
           ▼                             ▼                             ▼ │
    ┌────────────┐              ┌─────────────┐              ┌──────────┐│
    │   HIRE     │              │    MAYBE    │              │  REJECT  ││
    │  (≥75pts)  │              │  (50-74pts) │              │ (<50pts) ││
    └────────────┘              └─────────────┘              └──────────┘│
           │                             │                             │ │
           └─────────────────────────────┴─────────────────────────────┘ │
                                         │                               │
                                         ▼                               │
                             ┌────────────────────┐                      │
                             │ FINAL_REPORT_READY │                      │
                             └──────────┬─────────┘                      │
                                        │                                │
          ┌─────────────────────────────┼─────────────────┐              │
          │                             │                 │              │
          ▼                             ▼                 │              │
┌────────────────────┐      ┌─────────────────────┐       │              │
│ Send Recruiter     │      │ Send Candidate      │       │ (Multi-     │
│ Notification       │      │ Notification        │       │  workflow)  │
└─────────┬──────────┘      └──────────┬──────────┘       │              │
          │                            │                  │              │
          └────────────┬───────────────┘                  │              │
                       ▼                                  │              │
             ┌───────────────────┐                        │              │
             │ NOTIFICATION_SENT │ ◄──────────────────────┘              │
             └─────────┬─────────┘                                       │
                       │                                                 │
                       ▼                                                 │
             ┌───────────────────┐                                       │
             │  Log Notification │                                       │
             └─────────┬─────────┘                                       │
                       │                                                 │
                       ▼                                                 │
             ┌───────────────────┐                                       │
             │ PIPELINE_COMPLETE │ ◄─────────────────────────────────────┘
             └───────────────────┘
```

## 🎯 Features

### Core Architecture
- ✅ **Thin API Endpoints**: APIs only emit events, no business logic
- ✅ **Event-Driven Workflows**: All processing in Motia event steps
- ✅ **AI-Powered**: Resume parsing, skill extraction, question generation, answer evaluation

### Extraordinary Features (Demo-Friendly)
- 🔁 **Multiple Workflows Triggered by Same Event**: `SKILLS_EXTRACTED` triggers both skill processing and logging
- ⏳ **Simulated Async Delays**: Shows background processing in action
- 🔍 **Workflow Logs Visible in UI**: Full audit trail of the hiring pipeline
- 🔄 **Retry Logic for AI Failures**: Built-in resilience for AI operations
- 🌳 **Conditional Branching**: Hire/Maybe/Reject decisions route differently

## 📋 Required Events

| Event | Description |
|-------|-------------|
| `CANDIDATE_APPLIED` | New candidate application received |
| `RESUME_PARSED` | Resume text parsed into sections |
| `SKILLS_EXTRACTED` | Technical and soft skills identified |
| `INTERVIEW_STARTED` | Interview session initiated |
| `QUESTION_GENERATED` | Interview questions created by AI |
| `ANSWER_SUBMITTED` | Candidate submitted an answer |
| `ANSWER_EVALUATED` | AI evaluated the answer |
| `FINAL_REPORT_READY` | Hiring decision and report generated |
| `NOTIFICATION_SENT` | Notifications sent to recruiter/candidate |

## 🔄 Workflows

### 1. Resume Processing Workflow
**Triggered by**: `CANDIDATE_APPLIED`

1. Parse resume text into structured sections
2. Extract technical and soft skills using AI
3. Score candidate (0-100)
4. Emit `SKILLS_EXTRACTED`

### 2. Interview Question Workflow
**Triggered by**: `INTERVIEW_STARTED`

1. Generate role-specific interview questions using AI
2. Store questions in session
3. Emit `QUESTION_GENERATED`

### 3. Answer Evaluation Workflow
**Triggered by**: `ANSWER_SUBMITTED`

1. Evaluate answer using AI
2. Score answer and provide feedback
3. Save evaluation
4. Emit `ANSWER_EVALUATED`

### 4. Final Report Workflow
**Triggered by**: `ANSWER_EVALUATED` (when last question answered)

1. Aggregate resume score + interview scores
2. **Conditional branching**:
   - ≥75 points → HIRE
   - 50-74 points → MAYBE
   - <50 points → REJECT
3. Generate detailed AI feedback
4. Emit `FINAL_REPORT_READY`

### 5. Notification Workflow
**Triggered by**: `FINAL_REPORT_READY`

1. Send detailed report to recruiter
2. Send feedback summary to candidate
3. Emit `NOTIFICATION_SENT`

## 🔌 API Endpoints (Thin Only)

### Candidate Apply
```bash
POST /apply
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "resumeText": "Software Engineer with 5 years experience in TypeScript, React, Node.js...",
  "role": "Senior Software Engineer"
}
```

### Start Interview
```bash
POST /interview/start
Content-Type: application/json

{
  "candidateId": "cand-xxx",
  "role": "Senior Software Engineer"
}
```

### Submit Answer
```bash
POST /interview/answer
Content-Type: application/json

{
  "sessionId": "session-xxx",
  "questionId": "session-xxx-q1",
  "answerText": "In my previous role, I led a team of 5 engineers..."
}
```

### Get Candidate Status
```bash
GET /candidates/:candidateId
```

### Get Interview Questions
```bash
GET /interview/:sessionId/questions
```

### Get Workflow Logs
```bash
GET /candidates/:candidateId/logs
```

### List All Candidates
```bash
GET /candidates
```

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Generate TypeScript types
npm run generate-types

# Start development server
npm run dev
```

The Motia Workbench will be available at `http://localhost:3000`

## 📁 Project Structure

```
src/
├── api/                                    # Thin API endpoints
│   ├── apply.step.ts                       # POST /apply
│   ├── start-interview.step.ts             # POST /interview/start
│   ├── submit-answer.step.ts               # POST /interview/answer
│   ├── get-candidate.step.ts               # GET /candidates/:id
│   ├── get-questions.step.ts               # GET /interview/:id/questions
│   ├── get-logs.step.ts                    # GET /candidates/:id/logs
│   └── list-candidates.step.ts             # GET /candidates
├── workflows/
│   ├── resume-processing/
│   │   ├── parse-resume.step.ts            # Parse resume text
│   │   ├── extract-skills.step.ts          # Extract skills with AI
│   │   └── notify-resume-processed.step.ts # Multi-workflow demo
│   ├── interview/
│   │   ├── generate-questions.step.ts      # Generate questions with AI
│   │   └── evaluate-answer.step.ts         # Evaluate answers with AI
│   ├── report/
│   │   └── generate-report.step.ts         # Generate final report
│   └── notification/
│       ├── send-recruiter-notification.step.ts
│       ├── send-candidate-notification.step.ts
│       └── log-notification.step.ts
├── cron/
│   └── stale-applications-cleanup.step.ts  # Hourly cleanup job
├── services/
│   ├── ai.service.ts                       # AI operations (OpenAI/Gemini)
│   └── types.ts                            # TypeScript definitions
└── middlewares/
    └── core.middleware.ts                  # Error handling, logging
```

## 🧠 AI Integration

The AI service (`src/services/ai.service.ts`) provides:

- **Resume Parsing**: Extracts structured sections from resume text
- **Skill Extraction**: Identifies technical and soft skills with confidence scores
- **Question Generation**: Creates role-specific interview questions
- **Answer Evaluation**: Scores answers and provides detailed feedback
- **Report Generation**: Creates final hiring decision with recommendations

### Retry Logic
All AI operations include retry logic with exponential backoff:

```typescript
async function withRetry<T>(
  operation: () => Promise<T>,
  maxRetries: number = 3,
  delayMs: number = 1000
): Promise<T>
```

## 🔧 Configuration

### motia.config.ts
```typescript
import { config } from 'motia'

export default config({
  plugins: [
    observabilityPlugin,  // Workflow visualization
    statesPlugin,         // State management UI
    endpointPlugin,       // API testing
    logsPlugin,           // Log viewer
  ],
})
```

## 📊 Demo Flow

1. **Apply**: Submit a candidate application
2. **Watch**: See resume parsing and skill extraction in Workbench logs
3. **Start Interview**: Trigger AI question generation
4. **Answer Questions**: Submit answers one by one
5. **View Report**: See the conditional branching (Hire/Maybe/Reject)
6. **Check Notifications**: View recruiter and candidate notifications

## 🎨 Workbench Flows

- **hiring-pipeline**: Main end-to-end flow
- **resume-workflow**: Resume processing steps
- **interview-flow**: Interview and evaluation steps
- **report-workflow**: Report generation
- **notification-flow**: Notification sending
- **logging-flow**: Audit trail steps
- **maintenance**: Cron cleanup jobs

## 📝 License

MIT
