/**
 * HireFlow AI - Resume Processed Notification Step
 * 
 * EXTRAORDINARY FEATURE: Multiple workflows triggered by same event
 * 
 * This step also subscribes to SKILLS_EXTRACTED (same as other workflows)
 * to demonstrate multiple workflows reacting to the same event.
 * 
 * It logs the resume processing completion for the workflow logs visible in UI.
 */

import { EventConfig, Handlers } from 'motia'
import { z } from 'zod'

const inputSchema = z.object({
  candidateId: z.string(),
  skills: z.object({
    candidateId: z.string(),
    technicalSkills: z.array(z.any()),
    softSkills: z.array(z.any()),
    overallScore: z.number(),
    extractedAt: z.string(),
  }),
})

export const config: EventConfig = {
  type: 'event',
  name: 'LogResumeProcessed',
  description: 'Log resume processing completion (multi-workflow demo)',
  subscribes: ['SKILLS_EXTRACTED'],
  emits: [],
  input: inputSchema,
  flows: ['hiring-pipeline', 'resume-workflow', 'logging-flow'],
}

export const handler: Handlers['LogResumeProcessed'] = async (input, { logger, state, traceId }) => {
  const { candidateId, skills } = input
  
  // EXTRAORDINARY FEATURE: Workflow logs visible in UI
  // This creates a detailed log entry that can be viewed in the Workbench
  
  const logEntry = {
    timestamp: new Date().toISOString(),
    traceId,
    event: 'RESUME_PROCESSING_COMPLETE',
    candidateId,
    summary: {
      technicalSkills: skills.technicalSkills.map((s: any) => s.name),
      softSkills: skills.softSkills.map((s: any) => s.name),
      score: skills.overallScore,
      decision: skills.overallScore >= 60 ? 'Proceed to Interview' : 'Review Required',
    },
  }

  // Store in workflow logs
  const existingLogs = (await state.get('workflow-logs', candidateId) as any[]) || []
  await state.set('workflow-logs', candidateId, [...existingLogs, logEntry])

  logger.info('[LogResumeProcessed] ═══════════════════════════════════════════')
  logger.info('[LogResumeProcessed] 📄 RESUME PROCESSING COMPLETE')
  logger.info('[LogResumeProcessed] ═══════════════════════════════════════════')
  logger.info('[LogResumeProcessed] Candidate ID:', { candidateId })
  logger.info('[LogResumeProcessed] Technical Skills:', { skills: skills.technicalSkills.map((s: any) => s.name) })
  logger.info('[LogResumeProcessed] Soft Skills:', { skills: skills.softSkills.map((s: any) => s.name) })
  logger.info('[LogResumeProcessed] Resume Score:', { score: skills.overallScore })
  logger.info('[LogResumeProcessed] Recommendation:', { 
    recommendation: skills.overallScore >= 60 ? '✅ Proceed to Interview' : '⚠️ Review Required' 
  })
  logger.info('[LogResumeProcessed] ═══════════════════════════════════════════')
}

