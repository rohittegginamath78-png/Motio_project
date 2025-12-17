/**
 * HireFlow AI - Generate Interview Questions Step
 * 
 * WORKFLOW: Interview Question Generation
 * Triggered by: INTERVIEW_STARTED
 * Emits: QUESTION_GENERATED
 * 
 * Generates role-specific interview questions based on candidate skills using AI.
 */

import { EventConfig, Handlers } from 'motia'
import { z } from 'zod'
import { generateInterviewQuestions } from '../../services/ai.service'
import type { ExtractedSkills } from '../../services/types'

const inputSchema = z.object({
  candidateId: z.string(),
  sessionId: z.string(),
  role: z.string(),
  startedAt: z.string(),
})

export const config: EventConfig = {
  type: 'event',
  name: 'GenerateQuestions',
  description: 'Generate role-specific interview questions using AI',
  subscribes: ['INTERVIEW_STARTED'],
  emits: ['QUESTION_GENERATED'],
  input: inputSchema,
  flows: ['hiring-pipeline', 'interview-flow'],
}

export const handler: Handlers['GenerateQuestions'] = async (input, { emit, logger, state }) => {
  const { candidateId, sessionId, role, startedAt } = input
  
  logger.info('[GenerateQuestions] Starting question generation', {
    candidateId,
    sessionId,
    role,
  })

  // Get candidate's extracted skills
  const skills = await state.get('extracted-skills', candidateId) as ExtractedSkills
  
  if (!skills) {
    logger.warn('[GenerateQuestions] No skills found for candidate, using defaults', { candidateId })
  }

  // Create interview session in state
  const session = {
    id: sessionId,
    candidateId,
    role,
    questions: [] as any[],
    answers: [] as any[],
    status: 'pending' as const,
    startedAt,
  }
  
  await state.set('interview-sessions', sessionId, session)
  await state.set('candidate-sessions', candidateId, session)

  // EXTRAORDINARY FEATURE: Simulated async delay (shows background processing)
  logger.info('[GenerateQuestions] ⏳ AI is generating questions (async processing)...', { sessionId })

  // Generate questions using AI service
  const questions = await generateInterviewQuestions(
    sessionId,
    role,
    skills || {
      candidateId,
      technicalSkills: [],
      softSkills: [],
      overallScore: 50,
      extractedAt: new Date().toISOString(),
    }
  )

  logger.info('[GenerateQuestions] Questions generated successfully', {
    sessionId,
    questionCount: questions.length,
    categories: questions.map(q => q.category),
  })

  // Update session with questions
  const updatedSession = {
    ...session,
    questions,
    status: 'in_progress' as const,
  }
  
  await state.set('interview-sessions', sessionId, updatedSession)
  await state.set('candidate-sessions', candidateId, updatedSession)

  // Emit event
  await emit({
    topic: 'QUESTION_GENERATED',
    data: {
      sessionId,
      candidateId,
      questions,
    },
  })

  logger.info('[GenerateQuestions] Emitted QUESTION_GENERATED event', {
    sessionId,
    candidateId,
  })
}

