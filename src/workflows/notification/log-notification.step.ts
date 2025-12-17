/**
 * HireFlow AI - Log Notification Step
 * 
 * WORKFLOW: Notification Logging
 * Triggered by: NOTIFICATION_SENT
 * 
 * Final step in the hiring pipeline - logs all notifications
 * for audit trail and workflow visibility in UI.
 */

import { EventConfig, Handlers } from 'motia'
import { z } from 'zod'

const inputSchema = z.object({
  candidateId: z.string(),
  notifications: z.array(z.object({
    id: z.string(),
    type: z.enum(['recruiter', 'candidate']),
    recipientEmail: z.string(),
    subject: z.string(),
    body: z.string(),
    sentAt: z.string(),
  })),
  type: z.string(),
})

export const config: EventConfig = {
  type: 'event',
  name: 'LogNotification',
  description: 'Log notifications for audit trail',
  subscribes: ['NOTIFICATION_SENT'],
  emits: [],
  input: inputSchema,
  flows: ['hiring-pipeline', 'notification-flow', 'logging-flow'],
}

export const handler: Handlers['LogNotification'] = async (input, { logger, state, traceId }) => {
  const { candidateId, notifications, type } = input
  
  // Store in workflow logs
  const logEntry = {
    timestamp: new Date().toISOString(),
    traceId,
    event: 'NOTIFICATION_SENT',
    candidateId,
    summary: {
      type,
      recipients: notifications.map(n => n.recipientEmail),
      subjects: notifications.map(n => n.subject),
    },
  }

  const existingLogs = (await state.get('workflow-logs', candidateId) as any[]) || []
  await state.set('workflow-logs', candidateId, [...existingLogs, logEntry])

  logger.info('[LogNotification] ═══════════════════════════════════════════')
  logger.info('[LogNotification] ✅ NOTIFICATION LOGGED')
  logger.info('[LogNotification] ═══════════════════════════════════════════')
  logger.info('[LogNotification] Candidate:', { candidateId })
  logger.info('[LogNotification] Type:', { type })
  logger.info('[LogNotification] Recipients:', { 
    recipients: notifications.map(n => n.recipientEmail) 
  })
  logger.info('[LogNotification] ═══════════════════════════════════════════')

  // Check if this is the final notification (both sent)
  const allNotifications = (await state.get('notifications', candidateId) as any[]) || []
  const hasRecruiter = allNotifications.some(n => n.type === 'recruiter')
  const hasCandidate = allNotifications.some(n => n.type === 'candidate')

  if (hasRecruiter && hasCandidate) {
    logger.info('[LogNotification] 🎊 ═══════════════════════════════════════════')
    logger.info('[LogNotification] 🎊 HIRING PIPELINE COMPLETE!')
    logger.info('[LogNotification] 🎊 ═══════════════════════════════════════════')
    logger.info('[LogNotification] All notifications sent for candidate', { candidateId })
    
    // Final log entry
    const finalLogEntry = {
      timestamp: new Date().toISOString(),
      traceId,
      event: 'PIPELINE_COMPLETE',
      candidateId,
      summary: {
        message: 'Hiring pipeline completed successfully',
        totalNotifications: allNotifications.length,
      },
    }
    
    await state.set('workflow-logs', candidateId, [...existingLogs, logEntry, finalLogEntry])
  }
}

