/**
 * HireFlow AI - Submit Answer API
 * 
 * THIN API: Only accepts answer and emits ANSWER_SUBMITTED event
 * All business logic lives in the Answer Evaluation Workflow
 */

import { ApiRouteConfig, Handlers } from 'motia'
import { z } from 'zod'
import { coreMiddleware } from '../middlewares/core.middleware'

const bodySchema = z.object({
  sessionId: z.string().min(1, 'Session ID is required'),
  questionId: z.string().min(1, 'Question ID is required'),
  answerText: z.string().min(10, 'Answer must be at least 10 characters'),
})

export const config: ApiRouteConfig = {
  type: 'api',
  name: 'SubmitAnswer',
  description: 'Submit interview answer and emit ANSWER_SUBMITTED event',
  path: '/interview/answer',
  method: 'POST',
  emits: ['ANSWER_SUBMITTED'],
  flows: ['hiring-pipeline', 'interview-flow'],
  middleware: [coreMiddleware],
  bodySchema,
  responseSchema: {
    202: z.object({
      success: z.boolean(),
      message: z.string(),
      questionId: z.string(),
      traceId: z.string(),
    }),
    404: z.object({
      error: z.string(),
    }),
  },
}

export const handler: Handlers['SubmitAnswer'] = async (req, { emit, logger, state, traceId }) => {
  const { sessionId, questionId, answerText } = bodySchema.parse(req.body)
  
  // Verify session exists
  const session = await state.get('interview-sessions', sessionId)
  
  if (!session) {
    logger.warn('[SubmitAnswer] Session not found', { sessionId })
    return {
      status: 404,
      body: {
        error: `Interview session ${sessionId} not found.`,
      },
    }
  }
  
  logger.info('[SubmitAnswer] Answer received', {
    sessionId,
    questionId,
    answerLength: answerText.length,
  })

  // THIN API: Only emit event, no business logic
  await emit({
    topic: 'ANSWER_SUBMITTED',
    data: {
      sessionId,
      candidateId: (session as any).candidateId,
      questionId,
      answerText,
      submittedAt: new Date().toISOString(),
    },
  })

  logger.info('[SubmitAnswer] Event emitted, evaluation will happen in background', {
    questionId,
  })

  return {
    status: 202,
    body: {
      success: true,
      message: 'Answer submitted. AI is evaluating your response...',
      questionId,
      traceId,
    },
  }
}

