export type UserAccount = {
  id: number
  displayName: string
  email: string
  createdAt: string
  updatedAt: string
}

export type AuthResponse = {
  token: string
  tokenType: 'Bearer'
  user: UserAccount
}

export type RegisterRequest = {
  displayName: string
  email: string
  password: string
}

export type LoginRequest = {
  email: string
  password: string
}

export type AuthSession = {
  token: string
  tokenType: 'Bearer'
  user: UserAccount
}
