import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { AuthState, TokenResponse } from '../../types'

// ─── Load persisted state from localStorage on first load ────────────────
const loadState = (): AuthState => {
    try {
        const accessToken = localStorage.getItem('access_token')
        const refreshToken = localStorage.getItem('refresh_token')
        const userStr = localStorage.getItem('user')
        if (accessToken && refreshToken && userStr) {
            return {
                accessToken,
                refreshToken,
                user: JSON.parse(userStr),
                isAuthenticated: true,
            }
        }
    } catch { }
    return { accessToken: null, refreshToken: null, user: null, isAuthenticated: false }
}

const authSlice = createSlice({
    name: 'auth',
    initialState: loadState(),
    reducers: {

        setCredentials: (state, action: PayloadAction<TokenResponse>) => {
            const { access_token, refresh_token, user } = action.payload
            state.accessToken = access_token
            state.refreshToken = refresh_token
            state.user = user
            state.isAuthenticated = true
            // Persist to localStorage
            localStorage.setItem('access_token', access_token)
            localStorage.setItem('refresh_token', refresh_token)
            localStorage.setItem('user', JSON.stringify(user))
        },

        logout: (state) => {
            state.accessToken = null
            state.refreshToken = null
            state.user = null
            state.isAuthenticated = false
            localStorage.removeItem('access_token')
            localStorage.removeItem('refresh_token')
            localStorage.removeItem('user')
        },

        updateAccessToken: (state, action: PayloadAction<string>) => {
            state.accessToken = action.payload
            localStorage.setItem('access_token', action.payload)
        },
    },
})

export const { setCredentials, logout, updateAccessToken } = authSlice.actions
export default authSlice.reducer