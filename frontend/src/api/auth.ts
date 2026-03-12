import api from './axiosInstance'
import type { LoginRequest, TokenResponse, User } from '../types'

export const authApi = {

    login: async (data: LoginRequest): Promise<TokenResponse> => {
        const res = await api.post<TokenResponse>('/auth/login', data)
        return res.data
    },

    logout: async (refreshToken: string): Promise<void> => {
        await api.post('/auth/logout', { refresh_token: refreshToken })
    },

    getMe: async (): Promise<User> => {
        const res = await api.get<User>('/auth/me')
        return res.data
    },

    refreshToken: async (refreshToken: string): Promise<{ access_token: string }> => {
        const res = await api.post('/auth/refresh', { refresh_token: refreshToken })
        return res.data
    },

}