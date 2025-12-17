/**
 * HireFlow AI - Get Workflow Logs API
 * 
 * EXTRAORDINARY FEATURE: Workflow logs visible in UI
 * Returns all workflow logs for a candidate, enabling full visibility
 * of the hiring pipeline progress.
 */

import { ApiRouteConfig, Handlers } from 'motia'
import { z } from 'zod'
import { coreMiddleware } from '../middlewares/core.middleware'

export const config: ApiRouteConfig = {
  type: 'api',
  name: 'GetWorkflowLogs',
  description: 'Get workflow logs for a candidate (visible in UI)',
  path: '/candidates/:candidateId/logs',
  method: 'GET',
  emits: [],
  flows: ['hiring-pipeline', 'logging-flow'],
  middleware: [coreMiddleware],
  responseSchema: {
    200: z.object({
      candidateId: z.string(),
      logs: z.array(z.any()),
      totalEvents: z.number(),
    }),
    404: z.object({
      error: z.string(),
    }),
  },
}

export const handler: Handlers['GetWorkflowLogs'] = async (req, { logger, state }) => {
  const { candidateId } = req.pathParams
  
  logger.info('[GetWorkflowLogs] Fetching workflow logs', { candidateId })
  
  const candidate = await state.get('candidates', candidateId)
  
  if (!candidate) {
    return {
      status: 404,
      body: {
        error: `Candidate ${candidateId} not found`,
      },
    }
  }
  
  const logs = (await state.get('workflow-logs', candidateId) as any[]) || []
  
  logger.info('[GetWorkflowLogs] Returning logs', {
    candidateId,
    logCount: logs.length,
  })
  
  return {
    status: 200,
    body: {
      candidateId,
      logs,
      totalEvents: logs.length,
    },
  }
}

