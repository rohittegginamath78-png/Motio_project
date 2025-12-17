/**
 * HireFlow AI - Log Questions Ready Step
 * 
 * WORKFLOW: Interview Flow
 * Triggered by: QUESTION_GENERATED
 * 
 * Logs when questions are generated and ready for the candidate.
 * This step eliminates the "no subscriber" warning.
 */

import { EventConfig, Handlers } from 'motia'
import { z } from 'zod'

const inputSchema = z.object({
  sessionId: z.string(),
  candidateId: z.string(),
  questions: z.array(z.object({
    id: z.string(),
    sessionId: z.string(),
    questionText: z.string(),
    category: z.enum(['technical', 'behavioral', 'situational', 'cultural']),
    difficulty: z.enum(['easy', 'medium', 'hard']),
    expectedTopics: z.array(z.string()),
    order: z.number(),
  })),
})

export const config: EventConfig = {
  type: 'event',
  name: 'LogQuestionsReady',
  description: 'Log when interview questions are ready',
  subscribes: ['QUESTION_GENERATED'],
  emits: [],
  input: inputSchema,
  flows: ['hiring-pipeline', 'interview-flow', 'logging-flow'],
}

export const handler: Handlers['LogQuestionsReady'] = async (input, { logger, state, traceId }) => {
  const { sessionId, candidateId, questions } = input

  // Store in workflow logs
  const logEntry = {
    timestamp: new Date().toISOString(),
    traceId,
    event: 'QUESTIONS_READY',
    candidateId,
    summary: {
      sessionId,
      questionCount: questions.length,
      categories: questions.map(q => q.category),
      difficulties: questions.map(q => q.difficulty),
    },
  }

  const existingLogs = (await state.get('workflow-logs', candidateId) as any[]) || []
  await state.set('workflow-logs', candidateId, [...existingLogs, logEntry])

  logger.info('[LogQuestionsReady] ═══════════════════════════════════════════')
  logger.info('[LogQuestionsReady] 📝 INTERVIEW QUESTIONS READY')
  logger.info('[LogQuestionsReady] ═══════════════════════════════════════════')
  logger.info('[LogQuestionsReady] Session:', { sessionId })
  logger.info('[LogQuestionsReady] Candidate:', { candidateId })
  logger.info('[LogQuestionsReady] Questions:', { count: questions.length })
  
  questions.forEach((q, i) => {
    logger.info(`[LogQuestionsReady] Q${i + 1}:`, {
      category: q.category,
      difficulty: q.difficulty,
      question: q.questionText.substring(0, 50) + '...',
    })
  })
  
  logger.info('[LogQuestionsReady] ═══════════════════════════════════════════')
  logger.info('[LogQuestionsReady] ✅ Candidate can now answer questions')
  logger.info('[LogQuestionsReady] ═══════════════════════════════════════════')
}

