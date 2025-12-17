/**
 * HireFlow AI - Send Recruiter Notification Step
 * 
 * WORKFLOW: Notification
 * Triggered by: FINAL_REPORT_READY
 * Emits: NOTIFICATION_SENT
 * 
 * Sends notification to recruiter about the final hiring decision.
 */

import { EventConfig, Handlers } from 'motia'
import { z } from 'zod'
import type { FinalReport, Notification } from '../../services/types'

const inputSchema = z.object({
  candidateId: z.string(),
  report: z.object({
    id: z.string(),
    candidateId: z.string(),
    resumeScore: z.number(),
    interviewScore: z.number(),
    overallScore: z.number(),
    decision: z.enum(['hire', 'maybe', 'reject']),
    summary: z.string(),
    detailedFeedback: z.object({
      strengths: z.array(z.string()),
      weaknesses: z.array(z.string()),
      recommendations: z.array(z.string()),
    }),
    generatedAt: z.string(),
  }),
})

export const config: EventConfig = {
  type: 'event',
  name: 'SendRecruiterNotification',
  description: 'Send notification to recruiter about hiring decision',
  subscribes: ['FINAL_REPORT_READY'],
  emits: ['NOTIFICATION_SENT'],
  input: inputSchema,
  flows: ['hiring-pipeline', 'notification-flow'],
}

export const handler: Handlers['SendRecruiterNotification'] = async (input, { emit, logger, state }) => {
  const { candidateId, report } = input
  
  logger.info('[SendRecruiterNotification] Preparing recruiter notification', {
    candidateId,
    decision: report.decision,
  })

  // Get candidate data
  const candidate = await state.get('candidates', candidateId) as any
  
  if (!candidate) {
    logger.error('[SendRecruiterNotification] Candidate not found', { candidateId })
    return
  }

  // EXTRAORDINARY FEATURE: Simulated async delay (shows background processing)
  await new Promise(resolve => setTimeout(resolve, 500))

  // Generate notification content based on decision
  const decisionEmoji = {
    hire: '🎉',
    maybe: '🤔',
    reject: '❌',
  }

  const decisionSubject = {
    hire: 'Strong Candidate - Recommend for Offer',
    maybe: 'Potential Candidate - Consider Second Interview',
    reject: 'Candidate Does Not Meet Requirements',
  }

  const notification: Notification = {
    id: `notif-${Date.now()}-recruiter`,
    type: 'recruiter',
    recipientEmail: 'recruiter@company.com', // In production, fetch from config
    subject: `${decisionEmoji[report.decision]} HireFlow: ${candidate.name} - ${decisionSubject[report.decision]}`,
    body: `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📊 HIREFLOW AI - CANDIDATE ASSESSMENT REPORT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

CANDIDATE: ${candidate.name}
EMAIL: ${candidate.email}
ROLE: ${candidate.role || 'Software Engineer'}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SCORES
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Resume Score:    ${report.resumeScore}/100
Interview Score: ${report.interviewScore}/100
Overall Score:   ${report.overallScore}/100

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
DECISION: ${report.decision.toUpperCase()}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${report.summary}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STRENGTHS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${report.detailedFeedback.strengths.map(s => `✓ ${s}`).join('\n')}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
RECOMMENDATIONS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${report.detailedFeedback.recommendations.map(r => `→ ${r}`).join('\n')}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Powered by HireFlow AI
    `.trim(),
    sentAt: new Date().toISOString(),
  }

  // Store notification
  const notifications = (await state.get('notifications', candidateId) as Notification[]) || []
  await state.set('notifications', candidateId, [...notifications, notification])

  logger.info('[SendRecruiterNotification] ═══════════════════════════════════════════')
  logger.info('[SendRecruiterNotification] 📧 RECRUITER NOTIFICATION SENT')
  logger.info('[SendRecruiterNotification] ═══════════════════════════════════════════')
  logger.info('[SendRecruiterNotification] To:', { email: notification.recipientEmail })
  logger.info('[SendRecruiterNotification] Subject:', { subject: notification.subject })
  logger.info('[SendRecruiterNotification] ═══════════════════════════════════════════')

  // Emit notification sent event
  await emit({
    topic: 'NOTIFICATION_SENT',
    data: {
      candidateId,
      notifications: [notification],
      type: 'recruiter',
    },
  })

  logger.info('[SendRecruiterNotification] Emitted NOTIFICATION_SENT event', {
    candidateId,
    notificationType: 'recruiter',
  })
}

