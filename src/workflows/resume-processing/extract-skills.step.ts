/**
 * HireFlow AI - Extract Skills Step
 * 
 * WORKFLOW: Resume Processing
 * Triggered by: RESUME_PARSED
 * Emits: SKILLS_EXTRACTED
 * 
 * Extracts technical and soft skills from parsed resume using AI.
 * Also calculates an initial candidate score (0-100).
 */

import { EventConfig, Handlers } from 'motia'
import { z } from 'zod'
import { extractSkills } from '../../services/ai.service'
import type { ParsedResume } from '../../services/types'

const inputSchema = z.object({
  candidateId: z.string(),
  parsedResume: z.object({
    candidateId: z.string(),
    sections: z.object({
      summary: z.string().optional(),
      experience: z.array(z.string()),
      education: z.array(z.string()),
      certifications: z.array(z.string()),
    }),
    rawText: z.string(),
    parsedAt: z.string(),
  }),
})

export const config: EventConfig = {
  type: 'event',
  name: 'ExtractSkills',
  description: 'Extract skills and score candidate from parsed resume',
  subscribes: ['RESUME_PARSED'],
  emits: ['SKILLS_EXTRACTED'],
  input: inputSchema,
  flows: ['hiring-pipeline', 'resume-workflow'],
}

export const handler: Handlers['ExtractSkills'] = async (input, { emit, logger, state }) => {
  const { candidateId, parsedResume } = input
  
  logger.info('[ExtractSkills] Starting skill extraction', {
    candidateId,
    experienceItems: parsedResume.sections.experience.length,
  })

  // Extract skills using AI service
  const skills = await extractSkills(candidateId, parsedResume as ParsedResume)
  
  logger.info('[ExtractSkills] Skills extracted successfully', {
    candidateId,
    technicalSkillsCount: skills.technicalSkills.length,
    softSkillsCount: skills.softSkills.length,
    overallScore: skills.overallScore,
  })

  // Store extracted skills
  await state.set('extracted-skills', candidateId, skills)

  // Update candidate with status
  const candidate = await state.get('candidates', candidateId) as any
  if (candidate) {
    await state.set('candidates', candidateId, {
      ...candidate,
      status: 'skills_extracted',
      resumeScore: skills.overallScore,
    })
  }

  // Emit event to continue workflow
  await emit({
    topic: 'SKILLS_EXTRACTED',
    data: {
      candidateId,
      skills,
    },
  })

  logger.info('[ExtractSkills] Emitted SKILLS_EXTRACTED event', {
    candidateId,
    score: skills.overallScore,
  })
}

