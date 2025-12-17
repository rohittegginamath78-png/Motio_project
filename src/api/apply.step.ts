/**
 * HireFlow AI - Candidate Apply API
 * 
 * THIN API: Only accepts data and emits CANDIDATE_APPLIED event
 * All business logic lives in the Resume Processing Workflow
 */

import { ApiRouteConfig, Handlers } from 'motia'
import { z } from 'zod'
import { coreMiddleware } from '../middlewares/core.middleware'

const bodySchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Valid email is required'),
  resumeText: z.string().min(50, 'Resume must be at least 50 characters'),
  role: z.string().optional().default('Software Engineer'),
})

export const config: ApiRouteConfig = {
  type: 'api',
  name: 'CandidateApply',
  description: 'Accept candidate application and emit CANDIDATE_APPLIED event',
  path: '/apply',
  method: 'POST',
  emits: ['CANDIDATE_APPLIED'],
  flows: ['hiring-pipeline'],
  middleware: [coreMiddleware],
  bodySchema,
  responseSchema: {
    202: z.object({
      success: z.boolean(),
      message: z.string(),
      candidateId: z.string(),
      traceId: z.string(),
    }),
  },
}

export const handler: Handlers['CandidateApply'] = async (req, { emit, logger, traceId }) => {
  const { name, email, resumeText, role } = bodySchema.parse(req.body)
  
  // Generate candidate ID
  const candidateId = `cand-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
  
  logger.info('[CandidateApply] New application received', {
    candidateId,
    name,
    email,
    role,
    resumeLength: resumeText.length,
  })

  // THIN API: Only emit event, no business logic
  await emit({
    topic: 'CANDIDATE_APPLIED',
    data: {
      candidateId,
      name,
      email,
      resumeText,
      role,
      appliedAt: new Date().toISOString(),
    },
  })

  logger.info('[CandidateApply] Event emitted, processing will continue in background', {
    candidateId,
  })

  // Return immediately - processing happens async via workflows
  return {
    status: 202,
    body: {
      success: true,
      message: 'Application received. Processing your resume in background...',
      candidateId,
      traceId,
    },
  }
}

