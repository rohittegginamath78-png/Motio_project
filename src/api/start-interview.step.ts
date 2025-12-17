/**
 * HireFlow AI - Start Interview API
 * 
 * THIN API: Only accepts candidate ID and emits INTERVIEW_STARTED event
 * All business logic lives in the Interview Question Workflow
 */

import { ApiRouteConfig, Handlers } from 'motia'
import { z } from 'zod'
import { coreMiddleware } from '../middlewares/core.middleware'

const bodySchema = z.object({
  candidateId: z.string().min(1, 'Candidate ID is required'),
  role: z.string().optional().default('Software Engineer'),
})

export const config: ApiRouteConfig = {
  type: 'api',
  name: 'StartInterview',
  description: 'Start interview session and emit INTERVIEW_STARTED event',
  path: '/interview/start',
  method: 'POST',
  emits: ['INTERVIEW_STARTED'],
  flows: ['hiring-pipeline', 'interview-flow'],
  middleware: [coreMiddleware],
  bodySchema,
  responseSchema: {
    202: z.object({
      success: z.boolean(),
      message: z.string(),
      sessionId: z.string(),
      candidateId: z.string(),
      traceId: z.string(),
    }),
    404: z.object({
      error: z.string(),
    }),
  },
}

export const handler: Handlers['StartInterview'] = async (req, { emit, logger, state, traceId }) => {
  const { candidateId, role } = bodySchema.parse(req.body)
  
  // Verify candidate exists in state
  const candidate = await state.get('candidates', candidateId)
  
  if (!candidate) {
    logger.warn('[StartInterview] Candidate not found', { candidateId })
    return {
      status: 404,
      body: {
        error: `Candidate ${candidateId} not found. Please apply first.`,
      },
    }
  }
  
  // Generate session ID
  const sessionId = `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
  
  logger.info('[StartInterview] Starting interview session', {
    candidateId,
    sessionId,
    role,
  })

  // THIN API: Only emit event, no business logic
  await emit({
    topic: 'INTERVIEW_STARTED',
    data: {
      candidateId,
      sessionId,
      role,
      startedAt: new Date().toISOString(),
    },
  })

  logger.info('[StartInterview] Event emitted, questions will be generated in background', {
    sessionId,
  })

  return {
    status: 202,
    body: {
      success: true,
      message: 'Interview session started. Questions are being generated...',
      sessionId,
      candidateId,
      traceId,
    },
  }
}

