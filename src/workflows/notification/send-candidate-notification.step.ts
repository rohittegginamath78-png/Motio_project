/**
 * HireFlow AI - Send Candidate Notification Step
 * 
 * WORKFLOW: Notification
 * Triggered by: FINAL_REPORT_READY
 * Emits: NOTIFICATION_SENT
 * 
 * EXTRAORDINARY FEATURE: Multiple workflows triggered by same event
 * Both SendRecruiterNotification and SendCandidateNotification
 * subscribe to FINAL_REPORT_READY event.
 * 
 * Sends feedback summary to the candidate.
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
  name: 'SendCandidateNotification',
  description: 'Send feedback summary to candidate (multi-workflow demo)',
  subscribes: ['FINAL_REPORT_READY'],
  emits: ['NOTIFICATION_SENT'],
  input: inputSchema,
  flows: ['hiring-pipeline', 'notification-flow'],
}

export const handler: Handlers['SendCandidateNotification'] = async (input, { emit, logger, state }) => {
  const { candidateId, report } = input
  
  logger.info('[SendCandidateNotification] Preparing candidate notification', {
    candidateId,
    decision: report.decision,
  })

  // Get candidate data
  const candidate = await state.get('candidates', candidateId) as any
  
  if (!candidate) {
    logger.error('[SendCandidateNotification] Candidate not found', { candidateId })
    return
  }

  // EXTRAORDINARY FEATURE: Simulated async delay (shows background processing)
  await new Promise(resolve => setTimeout(resolve, 750))

  // Generate candidate-friendly feedback (don't reveal exact scores for rejected)
  const feedbackMessages = {
    hire: {
      subject: "Great News About Your Application!",
      opening: "We're excited to share some great news with you!",
      closing: "A member of our team will reach out shortly to discuss next steps.",
    },
    maybe: {
      subject: "Update on Your Application",
      opening: "Thank you for taking the time to interview with us.",
      closing: "We may reach out to discuss additional opportunities or next steps.",
    },
    reject: {
      subject: "Thank You for Your Application",
      opening: "Thank you for your interest in joining our team and for the time you invested in the interview process.",
      closing: "We encourage you to apply for future positions that match your skills and experience.",
    },
  }

  const feedback = feedbackMessages[report.decision]

  const notification: Notification = {
    id: `notif-${Date.now()}-candidate`,
    type: 'candidate',
    recipientEmail: candidate.email,
    subject: `HireFlow: ${feedback.subject}`,
    body: `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Dear ${candidate.name},
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

${feedback.opening}

We carefully reviewed your resume and interview responses for the ${candidate.role || 'Software Engineer'} position.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
YOUR STRENGTHS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${report.detailedFeedback.strengths.map(s => `✓ ${s}`).join('\n')}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
AREAS FOR GROWTH
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${report.detailedFeedback.weaknesses.map(w => `• ${w}`).join('\n')}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

${feedback.closing}

We appreciate your interest in our company and wish you the best in your career journey.

Best regards,
The Hiring Team

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Powered by HireFlow AI
    `.trim(),
    sentAt: new Date().toISOString(),
  }

  // Store notification
  const notifications = (await state.get('notifications', candidateId) as Notification[]) || []
  await state.set('notifications', candidateId, [...notifications, notification])

  // Update candidate status
  await state.set('candidates', candidateId, {
    ...candidate,
    status: 'notified',
    notifiedAt: new Date().toISOString(),
  })

  logger.info('[SendCandidateNotification] ═══════════════════════════════════════════')
  logger.info('[SendCandidateNotification] 📧 CANDIDATE NOTIFICATION SENT')
  logger.info('[SendCandidateNotification] ═══════════════════════════════════════════')
  logger.info('[SendCandidateNotification] To:', { email: notification.recipientEmail })
  logger.info('[SendCandidateNotification] Subject:', { subject: notification.subject })
  logger.info('[SendCandidateNotification] ═══════════════════════════════════════════')

  // Emit notification sent event
  await emit({
    topic: 'NOTIFICATION_SENT',
    data: {
      candidateId,
      notifications: [notification],
      type: 'candidate',
    },
  })

  logger.info('[SendCandidateNotification] Emitted NOTIFICATION_SENT event', {
    candidateId,
    notificationType: 'candidate',
  })
}

