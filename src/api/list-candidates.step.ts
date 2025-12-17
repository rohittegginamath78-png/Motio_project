/**
 * HireFlow AI - List Candidates API
 * 
 * Returns all candidates with their current status.
 * Useful for the recruiter dashboard.
 */

import { ApiRouteConfig, Handlers } from 'motia'
import { z } from 'zod'
import { coreMiddleware } from '../middlewares/core.middleware'

export const config: ApiRouteConfig = {
  type: 'api',
  name: 'ListCandidates',
  description: 'List all candidates with status',
  path: '/candidates',
  method: 'GET',
  emits: [],
  flows: ['hiring-pipeline'],
  middleware: [coreMiddleware],
  responseSchema: {
    200: z.object({
      candidates: z.array(z.any()),
      total: z.number(),
    }),
  },
}

export const handler: Handlers['ListCandidates'] = async (req, { logger, state }) => {
  logger.info('[ListCandidates] Fetching all candidates')
  
  const candidates = await state.getGroup('candidates')
  
  // Sort by appliedAt descending (newest first)
  const sortedCandidates = candidates.sort((a: any, b: any) => {
    return new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime()
  })
  
  logger.info('[ListCandidates] Returning candidates', {
    total: sortedCandidates.length,
  })
  
  return {
    status: 200,
    body: {
      candidates: sortedCandidates,
      total: sortedCandidates.length,
    },
  }
}

