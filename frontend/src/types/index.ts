// ─── User ────────────────────────────────────────────────────────────────────

export type UserRole = 'admin' | 'trainer' | 'trainee'

export interface User {
    id: string
    email: string
    first_name: string
    last_name: string
    full_name: string
    role: UserRole
    is_active: boolean
    department: string | null
    avatar_url: string | null
    created_at: string
}

// ─── Auth ────────────────────────────────────────────────────────────────────

export interface LoginRequest {
    email: string
    password: string
}

export interface TokenResponse {
    access_token: string
    refresh_token: string
    token_type: string
    user: User
}

export interface AuthState {
    user: User | null
    accessToken: string | null
    refreshToken: string | null
    isAuthenticated: boolean
}

// ─── Users API ───────────────────────────────────────────────────────────────

export interface UserListResponse {
    users: User[]
    total: number
}

export interface CreateUserRequest {
    email: string
    password: string
    first_name: string
    last_name: string
    role: UserRole
    department?: string
}

export interface UpdateUserRequest {
    first_name?: string
    last_name?: string
    department?: string
    is_active?: boolean
}

// ─── Generic ─────────────────────────────────────────────────────────────────

export interface MessageResponse {
    message: string
}

export interface ApiError {
    detail: string
}