import { API_BASE_URL } from './config'
import type {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
} from '../types/auth'

const AUTH_ENDPOINT = `${API_BASE_URL}/api/auth`

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { message?: string }

    if (body.message) {
      return body.message
    }
  } catch {
    // Fall back to a status-based message below.
  }

  return `Request failed. Status: ${response.status}`
}

export async function registerUser(
  request: RegisterRequest,
): Promise<AuthResponse> {
  const response = await fetch(`${AUTH_ENDPOINT}/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  })

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response))
  }

  return response.json() as Promise<AuthResponse>
}

export async function loginUser(request: LoginRequest): Promise<AuthResponse> {
  const response = await fetch(`${AUTH_ENDPOINT}/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  })

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response))
  }

  return response.json() as Promise<AuthResponse>
}
