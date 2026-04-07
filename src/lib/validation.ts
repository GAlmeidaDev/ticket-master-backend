import type { NextFunction, Request, Response } from 'express'
import type { ZodError, ZodTypeAny } from 'zod'

type Schemas = {
  body?: ZodTypeAny
  query?: ZodTypeAny
  params?: ZodTypeAny
}

function formatIssues(error: ZodError) {
  return error.issues.map((issue) => ({
    path: issue.path.join('.'),
    message: issue.message,
  }))
}

export function validate(schemas: Schemas) {
  return (req: Request, res: Response, next: NextFunction) => {
    const bodyResult = schemas.body?.safeParse(req.body)
    if (bodyResult && !bodyResult.success) {
      return res.status(400).json({
        message: 'Invalid request body',
        issues: formatIssues(bodyResult.error),
      })
    }

    const queryResult = schemas.query?.safeParse(req.query)
    if (queryResult && !queryResult.success) {
      return res.status(400).json({
        message: 'Invalid query parameters',
        issues: formatIssues(queryResult.error),
      })
    }

    const paramsResult = schemas.params?.safeParse(req.params)
    if (paramsResult && !paramsResult.success) {
      return res.status(400).json({
        message: 'Invalid route parameters',
        issues: formatIssues(paramsResult.error),
      })
    }

    return next()
  }
}
