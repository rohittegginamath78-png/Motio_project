/**
 * HireFlow AI - Evaluate Answer Step
 * 
 * WORKFLOW: Answer Evaluation
 * Triggered by: ANSWER_SUBMITTED
 * Emits: ANSWER_EVALUATED
 * 
 * Evaluates interview answers using AI and determines if all questions are answered.
 */

import { EventConfig, Handlers } from 'motia'
import { z } from 'zod'
import { evaluateAnswer } from '../../services/ai.service'
import type { InterviewSession, InterviewQuestion } from '../../services/types'

const inputSchema = z.object({
  sessionId: z.string(),
  candidateId: z.string(),
  questionId: z.string(),
  answerText: z.string(),
  submittedAt: z.string(),
})

export const config: EventConfig = {
  type: 'event',
  name: 'EvaluateAnswer',
  description: 'Evaluate interview answer using AI',
  subscribes: ['ANSWER_SUBMITTED'],
  emits: ['ANSWER_EVALUATED'],
  input: inputSchema,
  flows: ['hiring-pipeline', 'interview-flow'],
}

export const handler: Handlers['EvaluateAnswer'] = async (input, { emit, logger, state }) => {
  const { sessionId, candidateId, questionId, answerText, submittedAt } = input
  
  logger.info('[EvaluateAnswer] Starting answer evaluation', {
    sessionId,
    questionId,
    answerLength: answerText.length,
  })

  // Get session
  const session = await state.get('interview-sessions', sessionId) as InterviewSession
  
  if (!session) {
    logger.error('[EvaluateAnswer] Session not found', { sessionId })
    return
  }

  // Find the question
  const question = session.questions.find(q => q.id === questionId)
  
  if (!question) {
    logger.error('[EvaluateAnswer] Question not found', { questionId })
    return
  }

  // EXTRAORDINARY FEATURE: Simulated async delay (shows background processing)
  logger.info('[EvaluateAnswer] ⏳ AI is evaluating answer (async processing)...', { questionId })

  // Evaluate answer using AI service
  const evaluation = await evaluateAnswer(question as InterviewQuestion, answerText)

  logger.info('[EvaluateAnswer] Answer evaluated', {
    questionId,
    score: evaluation.score,
    feedback: evaluation.feedback.substring(0, 100) + '...',
  })

  // Store the answer with evaluation
  const answer = {
    questionId,
    answerText,
    submittedAt,
    evaluation,
  }

  // Update session with new answer
  const updatedAnswers = [...session.answers, answer]
  const isLastQuestion = updatedAnswers.length >= session.questions.length

  const updatedSession: InterviewSession = {
    ...session,
    answers: updatedAnswers,
    status: isLastQuestion ? 'completed' : 'in_progress',
    completedAt: isLastQuestion ? new Date().toISOString() : undefined,
  }

  await state.set('interview-sessions', sessionId, updatedSession)
  await state.set('candidate-sessions', candidateId, updatedSession)

  // Store individual evaluations for easy access
  await state.set(`evaluations-${sessionId}`, questionId, evaluation)

  logger.info('[EvaluateAnswer] Session updated', {
    sessionId,
    answeredCount: updatedAnswers.length,
    totalQuestions: session.questions.length,
    isComplete: isLastQuestion,
  })

  // Emit event
  await emit({
    topic: 'ANSWER_EVALUATED',
    data: {
      sessionId,
      candidateId,
      questionId,
      evaluation,
      isLastQuestion,
    },
  })

  if (isLastQuestion) {
    logger.info('[EvaluateAnswer] 🎉 Interview completed! Final report will be generated.', {
      candidateId,
      sessionId,
    })
  }
}

