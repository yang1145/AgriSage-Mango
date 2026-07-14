export class HttpError extends Error {
  status: number
  code?: string

  constructor(status: number, message: string, code?: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

export function badRequest(message: string) {
  return new HttpError(400, message, 'BAD_REQUEST')
}

export function unauthorized(message = '未登录或登录已失效') {
  return new HttpError(401, message, 'UNAUTHORIZED')
}

export function forbidden(message = '无权限') {
  return new HttpError(403, message, 'FORBIDDEN')
}

export function notFound(message = '资源不存在') {
  return new HttpError(404, message, 'NOT_FOUND')
}

export function conflict(message: string) {
  return new HttpError(409, message, 'CONFLICT')
}
