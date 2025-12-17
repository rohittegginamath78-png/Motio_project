/**
 * HireFlow AI - Type Definitions
 * Event-driven AI hiring platform powered by Motia workflows
 */

// ============================================
// Core Domain Types
// ============================================

export interface Candidate {
  id: string
  name: string
  email: string
  resumeText: string
  role?: string
  appliedAt: string
  status: CandidateStatus
  resumeScore?: number
  finalReport?: string
  decision?: HiringDecision
  notifiedAt?: string
}

export type CandidateStatus = 
  | 'applied'
  | 'resume_parsed'
  | 'skills_extracted'
  | 'interview_started'
  | 'interview_completed'
  | 'report_ready'
  | 'notified'

export interface ParsedResume {
  candidateId: string
  sections: {
    summary?: string
    experience: string[]
    education: string[]
    certifications: string[]
  }
  rawText: string
  parsedAt: string
}

export interface ExtractedSkills {
  candidateId: string
  technicalSkills: Skill[]
  softSkills: Skill[]
  overallScore: number // 0-100
  extractedAt: string
}

export interface Skill {
  name: string
  level: 'beginner' | 'intermediate' | 'advanced' | 'expert'
  yearsOfExperience?: number
  confidence: number // 0-1
}

// ============================================
// Interview Types
// ============================================

export interface InterviewSession {
  id: string
  candidateId: string
  role: string
  questions: InterviewQuestion[]
  answers: InterviewAnswer[]
  status: 'pending' | 'in_progress' | 'completed'
  startedAt: string
  completedAt?: string
}

export interface InterviewQuestion {
  id: string
  sessionId: string
  questionText: string
  category: 'technical' | 'behavioral' | 'situational' | 'cultural'
  difficulty: 'easy' | 'medium' | 'hard'
  expectedTopics: string[]
  order: number
}

export interface InterviewAnswer {
  questionId: string
  answerText: string
  submittedAt: string
  evaluation?: AnswerEvaluation
}

export interface AnswerEvaluation {
  questionId: string
  score: number // 0-100
  feedback: string
  strengths: string[]
  improvements: string[]
  topicsCovered: string[]
  evaluatedAt: string
}

// ============================================
// Report Types
// ============================================

export interface FinalReport {
  id: string
  candidateId: string
  resumeScore: number
  interviewScore: number
  overallScore: number
  decision: HiringDecision
  summary: string
  detailedFeedback: {
    strengths: string[]
    weaknesses: string[]
    recommendations: string[]
  }
  generatedAt: string
}

export type HiringDecision = 'hire' | 'maybe' | 'reject'

// ============================================
// Notification Types
// ============================================

export interface Notification {
  id: string
  type: 'recruiter' | 'candidate'
  recipientEmail: string
  subject: string
  body: string
  sentAt: string
}

// ============================================
// Workflow Log Types
// ============================================

export interface WorkflowLog {
  timestamp: string
  traceId: string
  event: string
  candidateId: string
  summary: Record<string, any>
}

// ============================================
// Event Payloads
// ============================================

export interface CandidateAppliedEvent {
  candidateId: string
  name: string
  email: string
  resumeText: string
  role?: string
  appliedAt: string
}

export interface ResumeParsedEvent {
  candidateId: string
  parsedResume: ParsedResume
}

export interface SkillsExtractedEvent {
  candidateId: string
  skills: ExtractedSkills
}

export interface InterviewStartedEvent {
  candidateId: string
  sessionId: string
  role: string
  startedAt: string
}

export interface QuestionGeneratedEvent {
  sessionId: string
  candidateId: string
  questions: InterviewQuestion[]
}

export interface AnswerSubmittedEvent {
  sessionId: string
  candidateId: string
  questionId: string
  answerText: string
  submittedAt: string
}

export interface AnswerEvaluatedEvent {
  sessionId: string
  candidateId: string
  questionId: string
  evaluation: AnswerEvaluation
  isLastQuestion: boolean
}

export interface FinalReportReadyEvent {
  candidateId: string
  report: FinalReport
}

export interface NotificationSentEvent {
  candidateId: string
  notifications: Notification[]
  type: 'recruiter' | 'candidate'
}

