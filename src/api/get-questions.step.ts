/**
 * HireFlow AI - Get Interview Questions API
 * 
 * Retrieves interview questions for a session
 */

import { ApiRouteConfig, Handlers } from 'motia'
import { z } from 'zod'
import { coreMiddleware } from '../middlewares/core.middleware'

export const config: ApiRouteConfig = {
  type: 'api',
  name: 'GetQuestions',
  description: 'Get interview questions for a session',
  path: '/interview/:sessionId/questions',
  method: 'GET',
  emits: [],
  flows: ['interview-flow'],
  middleware: [coreMiddleware],
  responseSchema: {
    200: z.object({
      sessionId: z.string(),
      questions: z.array(z.any()),
      status: z.string(),
    }),
    404: z.object({
      error: z.string(),
    }),
  },
}

export const handler: Handlers['GetQuestions'] = async (req, { logger, state }) => {
  const { sessionId } = req.pathParams
  
  logger.info('[GetQuestions] Fetching session questions', { sessionId })
  
  const session = await state.get('interview-sessions', sessionId)
  
  if (!session) {
    return {
      status: 404,
      body: {
        error: `Session ${sessionId} not found`,
      },
    }
  }
  
  const sessionData = session as any
  
  return {
    status: 200,
    body: {
      sessionId,
      questions: sessionData.questions || [],
      status: sessionData.status,
    },
  }
}

