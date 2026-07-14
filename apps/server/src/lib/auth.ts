import bcrypt from 'bcryptjs'
import { SignJWT, jwtVerify } from 'jose'
import type { RoleKey } from '@agri-sage/shared'

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'agri-sage-mango-dev-secret-change-me',
)
const JWT_ISS = 'agri-sage-mango'
const JWT_EXP = '7d'

export interface JwtPayload {
  sub: string
  username: string
  role: RoleKey
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10)
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash)
}

export async function signToken(payload: JwtPayload) {
  return new SignJWT({
    username: payload.username,
    role: payload.role,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(payload.sub)
    .setIssuer(JWT_ISS)
    .setIssuedAt()
    .setExpirationTime(JWT_EXP)
    .sign(JWT_SECRET)
}

export async function verifyToken(token: string): Promise<JwtPayload> {
  const { payload } = await jwtVerify(token, JWT_SECRET, { issuer: JWT_ISS })
  return {
    sub: String(payload.sub),
    username: String(payload.username),
    role: payload.role as RoleKey,
  }
}
