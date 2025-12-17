/**
 * HireFlow AI - Core Middleware
 * Handles error catching, logging, and validation errors
 */

import type { ApiMiddleware } from 'motia'
import { ZodError } from 'zod'

export const coreMiddleware: ApiMiddleware = async (req, ctx, next) => {
  const { logger, traceId } = ctx
  const startTime = Date.now()

  logger.info('[HireFlow] Request started', {
    path: req.pathParams,
    traceId,
  })

  try {
    const response = await next()
    
    const duration = Date.now() - startTime
    logger.info('[HireFlow] Request completed', {
      status: response.status,
      duration: `${duration}ms`,
      traceId,
    })

    // Add trace ID to response headers for debugging
    return {
      ...response,
      headers: {
        ...response.headers,
        'X-Trace-Id': traceId,
        'X-Response-Time': `${duration}ms`,
      },
    }
  } catch (error: any) {
    const duration = Date.now() - startTime

    // Handle Zod validation errors
    if (error instanceof ZodError) {
      logger.error('[HireFlow] Validation error', {
        errors: error.errors,
        traceId,
        duration: `${duration}ms`,
      })

      return {
        status: 400,
        headers: { 'X-Trace-Id': traceId },
        body: {
          error: 'Validation failed',
          details: error.errors.map((e) => ({
            field: e.path.join('.'),
            message: e.message,
          })),
        },
      }
    }

    // Handle other errors
    logger.error('[HireFlow] Request failed', {
      error: error.message,
      stack: error.stack,
      traceId,
      duration: `${duration}ms`,
    })

    return {
      status: 500,
      headers: { 'X-Trace-Id': traceId },
      body: {
        error: 'Internal server error',
        message: process.env.NODE_ENV === 'development' ? error.message : undefined,
      },
    }
  }
}

