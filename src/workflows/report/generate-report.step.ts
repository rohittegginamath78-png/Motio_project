/**
 * HireFlow AI - Generate Final Report Step
 * 
 * WORKFLOW: Final Report Generation
 * Triggered by: ANSWER_EVALUATED (when isLastQuestion = true)
 * Emits: FINAL_REPORT_READY
 * 
 * EXTRAORDINARY FEATURE: Conditional branching (Hire vs Maybe vs Reject)
 * 
 * Aggregates resume score + interview scores and generates final decision.
 */

import { EventConfig, Handlers } from 'motia'
import { z } from 'zod'
import { generateFinalReport } from '../../services/ai.service'
import type { InterviewSession, ExtractedSkills, AnswerEvaluation } from '../../services/types'

const inputSchema = z.object({
  sessionId: z.string(),
  candidateId: z.string(),
  questionId: z.string(),
  evaluation: z.object({
    questionId: z.string(),
    score: z.number(),
    feedback: z.string(),
    strengths: z.array(z.string()),
    improvements: z.array(z.string()),
    topicsCovered: z.array(z.string()),
    evaluatedAt: z.string(),
  }),
  isLastQuestion: z.boolean(),
})

export const config: EventConfig = {
  type: 'event',
  name: 'GenerateFinalReport',
  description: 'Generate final hiring report with conditional decision',
  subscribes: ['ANSWER_EVALUATED'],
  emits: [
    { topic: 'FINAL_REPORT_READY', label: 'Report Generated' },
  ],
  input: inputSchema,
  flows: ['hiring-pipeline', 'report-workflow'],
}

export const handler: Handlers['GenerateFinalReport'] = async (input, { emit, logger, state, traceId }) => {
  const { sessionId, candidateId, isLastQuestion } = input
  
  // Only generate report when all questions are answered
  if (!isLastQuestion) {
    logger.info('[GenerateFinalReport] Not last question, skipping report generation', {
      sessionId,
      questionId: input.questionId,
    })
    return
  }

  logger.info('[GenerateFinalReport] ═══════════════════════════════════════════')
  logger.info('[GenerateFinalReport] 📊 GENERATING FINAL REPORT')
  logger.info('[GenerateFinalReport] ═══════════════════════════════════════════')
  
  logger.info('[GenerateFinalReport] All questions answered, generating final report', {
    sessionId,
    candidateId,
  })

  // Get candidate data
  const candidate = await state.get('candidates', candidateId) as any
  const skills = await state.get('extracted-skills', candidateId) as ExtractedSkills
  const session = await state.get('interview-sessions', sessionId) as InterviewSession

  if (!candidate || !session) {
    logger.error('[GenerateFinalReport] Missing candidate or session data', {
      candidateId,
      sessionId,
      hasCandidate: !!candidate,
      hasSession: !!session,
    })
    return
  }

  const resumeScore = skills?.overallScore || 50
  const evaluations = session.answers
    .map(a => a.evaluation)
    .filter((e): e is AnswerEvaluation => !!e)

  logger.info('[GenerateFinalReport] ⏳ AI is generating final report (async processing)...', {
    candidateId,
  })

  // Generate final report using AI
  const report = await generateFinalReport(candidateId, resumeScore, evaluations)

  // Store report
  await state.set('final-reports', candidateId, report)

  // Update candidate status
  await state.set('candidates', candidateId, {
    ...candidate,
    status: 'report_ready',
    finalReport: report.id,
    decision: report.decision,
  })

  // EXTRAORDINARY FEATURE: Conditional branching visualization
  logger.info('[GenerateFinalReport] ═══════════════════════════════════════════')
  logger.info('[GenerateFinalReport] 📋 FINAL REPORT GENERATED')
  logger.info('[GenerateFinalReport] ═══════════════════════════════════════════')
  logger.info('[GenerateFinalReport] Candidate:', { name: candidate.name, email: candidate.email })
  logger.info('[GenerateFinalReport] Resume Score:', { score: resumeScore })
  logger.info('[GenerateFinalReport] Interview Score:', { score: report.interviewScore })
  logger.info('[GenerateFinalReport] Overall Score:', { score: report.overallScore })
  
  // Conditional branching based on decision
  switch (report.decision) {
    case 'hire':
      logger.info('[GenerateFinalReport] 🎉 DECISION: HIRE', {
        decision: 'hire',
        summary: 'Strong candidate - recommend for offer',
      })
      break
    case 'maybe':
      logger.info('[GenerateFinalReport] 🤔 DECISION: MAYBE', {
        decision: 'maybe',
        summary: 'Potential candidate - consider second interview',
      })
      break
    case 'reject':
      logger.info('[GenerateFinalReport] ❌ DECISION: REJECT', {
        decision: 'reject',
        summary: 'Does not meet requirements',
      })
      break
  }
  
  logger.info('[GenerateFinalReport] ═══════════════════════════════════════════')

  // Store in workflow logs
  const logEntry = {
    timestamp: new Date().toISOString(),
    traceId,
    event: 'FINAL_REPORT_GENERATED',
    candidateId,
    summary: {
      resumeScore,
      interviewScore: report.interviewScore,
      overallScore: report.overallScore,
      decision: report.decision,
      strengths: report.detailedFeedback.strengths,
      recommendations: report.detailedFeedback.recommendations,
    },
  }

  const existingLogs = (await state.get('workflow-logs', candidateId) as any[]) || []
  await state.set('workflow-logs', candidateId, [...existingLogs, logEntry])

  // Emit event with report
  await emit({
    topic: 'FINAL_REPORT_READY',
    data: {
      candidateId,
      report,
    },
  })

  logger.info('[GenerateFinalReport] Emitted FINAL_REPORT_READY event', {
    candidateId,
    decision: report.decision,
  })
}

