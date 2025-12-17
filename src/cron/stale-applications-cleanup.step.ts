/**
 * HireFlow AI - Stale Applications Cleanup Cron
 * 
 * CRON: Runs every hour to check for stale applications
 * Emits: CANDIDATE_STALE (for demonstration)
 * 
 * This demonstrates how cron jobs can trigger workflows.
 */

import { CronConfig, Handlers } from 'motia'

export const config: CronConfig = {
  type: 'cron',
  name: 'StaleApplicationsCleanup',
  description: 'Check for stale applications and notify',
  cron: '0 * * * *', // Every hour
  emits: [],
  flows: ['hiring-pipeline', 'maintenance'],
}

export const handler: Handlers['StaleApplicationsCleanup'] = async ({ logger, state }) => {
  logger.info('[StaleApplicationsCleanup] ═══════════════════════════════════════════')
  logger.info('[StaleApplicationsCleanup] 🔄 CRON: Checking for stale applications')
  logger.info('[StaleApplicationsCleanup] ═══════════════════════════════════════════')
  
  const candidates = await state.getGroup('candidates')
  const now = new Date()
  const staleThreshold = 7 * 24 * 60 * 60 * 1000 // 7 days
  
  let staleCount = 0
  
  for (const candidate of candidates as any[]) {
    const appliedAt = new Date(candidate.appliedAt)
    const age = now.getTime() - appliedAt.getTime()
    
    // Check if application is stale (older than threshold and not completed)
    if (age > staleThreshold && candidate.status !== 'notified' && candidate.status !== 'report_ready') {
      staleCount++
      logger.warn('[StaleApplicationsCleanup] Stale application found', {
        candidateId: candidate.id,
        name: candidate.name,
        status: candidate.status,
        daysOld: Math.floor(age / (24 * 60 * 60 * 1000)),
      })
    }
  }
  
  logger.info('[StaleApplicationsCleanup] Cleanup check complete', {
    totalCandidates: candidates.length,
    staleApplications: staleCount,
  })
  
  logger.info('[StaleApplicationsCleanup] ═══════════════════════════════════════════')
}

