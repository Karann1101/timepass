import { jwtDecode } from 'jwt-decode'

export function decodeAccessToken(token) {
  const payload = jwtDecode(token)
  return {
    id: Number(payload.sub),
    name: payload.name ?? '',
    role: payload.role ?? '',
    exp: payload.exp,
  }
}

export function isTokenExpired(exp) {
  if (!exp) return true
  return exp * 1000 <= Date.now()
}
