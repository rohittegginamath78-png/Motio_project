/**
 * HireFlow AI - Parse Resume Step
 * 
 * WORKFLOW: Resume Processing
 * Triggered by: CANDIDATE_APPLIED
 * Emits: RESUME_PARSED
 * 
 * This is the first step in the resume processing workflow.
 * It parses the raw resume text into structured sections.
 */

import { EventConfig, Handlers } from 'motia'
import { z } from 'zod'
import { parseResume } from '../../services/ai.service'

const inputSchema = z.object({
  candidateId: z.string(),
  name: z.string(),
  email: z.string(),
  resumeText: z.string(),
  role: z.string().optional(),
  appliedAt: z.string(),
})

export const config: EventConfig = {
  type: 'event',
  name: 'ParseResume',
  description: 'Parse resume text into structured sections using AI',
  subscribes: ['CANDIDATE_APPLIED'],
  emits: ['RESUME_PARSED'],
  input: inputSchema,
  flows: ['hiring-pipeline', 'resume-workflow'],
}

export const handler: Handlers['ParseResume'] = async (input, { emit, logger, state }) => {
  const { candidateId, name, email, resumeText, role, appliedAt } = input
  
  logger.info('[ParseResume] Starting resume parsing', {
    candidateId,
    name,
    resumeLength: resumeText.length,
  })

  // Store candidate in state
  await state.set('candidates', candidateId, {
    id: candidateId,
    name,
    email,
    resumeText,
    role: role || 'Software Engineer',
    appliedAt,
    status: 'applied',
  })

  // Parse resume using AI service
  const parsedResume = await parseResume(candidateId, resumeText)
  
  logger.info('[ParseResume] Resume parsed successfully', {
    candidateId,
    sections: {
      hasSummary: !!parsedResume.sections.summary,
      experienceCount: parsedResume.sections.experience.length,
      educationCount: parsedResume.sections.education.length,
      certificationsCount: parsedResume.sections.certifications.length,
    },
  })

  // Store parsed resume
  await state.set('parsed-resumes', candidateId, parsedResume)

  // Update candidate status
  await state.set('candidates', candidateId, {
    id: candidateId,
    name,
    email,
    resumeText,
    role: role || 'Software Engineer',
    appliedAt,
    status: 'resume_parsed',
  })

  // Emit event to continue workflow
  await emit({
    topic: 'RESUME_PARSED',
    data: {
      candidateId,
      parsedResume,
    },
  })

  logger.info('[ParseResume] Emitted RESUME_PARSED event', { candidateId })
}

