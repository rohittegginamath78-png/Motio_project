/**
 * HireFlow AI - Get Candidate Status API
 * 
 * Retrieves candidate information, interview progress, and final report
 */

import { ApiRouteConfig, Handlers } from 'motia'
import { z } from 'zod'
import { coreMiddleware } from '../middlewares/core.middleware'

export const config: ApiRouteConfig = {
  type: 'api',
  name: 'GetCandidate',
  description: 'Get candidate status, scores, and report',
  path: '/candidates/:candidateId',
  method: 'GET',
  emits: [],
  flows: ['hiring-pipeline'],
  middleware: [coreMiddleware],
  responseSchema: {
    200: z.object({
      candidate: z.any(),
      skills: z.any().optional(),
      session: z.any().optional(),
      report: z.any().optional(),
      status: z.string(),
    }),
    404: z.object({
      error: z.string(),
    }),
  },
}

export const handler: Handlers['GetCandidate'] = async (req, { logger, state }) => {
  const { candidateId } = req.pathParams
  
  logger.info('[GetCandidate] Fetching candidate data', { candidateId })
  
  // Fetch all candidate-related data from state
  const candidate = await state.get('candidates', candidateId)
  
  if (!candidate) {
    return {
      status: 404,
      body: {
        error: `Candidate ${candidateId} not found`,
      },
    }
  }
  
  const skills = await state.get('extracted-skills', candidateId)
  const session = await state.get('candidate-sessions', candidateId)
  const report = await state.get('final-reports', candidateId)
  
  // Determine current status
  let status = 'applied'
  if (report) status = 'report_ready'
  else if (session && (session as any).status === 'completed') status = 'interview_completed'
  else if (session) status = 'interview_started'
  else if (skills) status = 'skills_extracted'
  
  logger.info('[GetCandidate] Returning candidate data', { candidateId, status })
  
  return {
    status: 200,
    body: {
      candidate,
      skills,
      session,
      report,
      status,
    },
  }
}

