import api from './axiosInstance'
import type {
    User,
    UserListResponse,
    CreateUserRequest,
    UpdateUserRequest,
    MessageResponse,
    UserRole,
} from '../types'

export const usersApi = {

    getAll: async (params?: {
        role?: UserRole
        skip?: number
        limit?: number
    }): Promise<UserListResponse> => {
        const res = await api.get<UserListResponse>('/users', { params })
        return res.data
    },

    getById: async (id: string): Promise<User> => {
        const res = await api.get<User>(`/users/${id}`)
        return res.data
    },

    create: async (data: CreateUserRequest): Promise<User> => {
        const res = await api.post<User>('/users', data)
        return res.data
    },

    update: async (id: string, data: UpdateUserRequest): Promise<User> => {
        const res = await api.put<User>(`/users/${id}`, data)
        return res.data
    },

    deactivate: async (id: string): Promise<MessageResponse> => {
        const res = await api.delete<MessageResponse>(`/users/${id}`)
        return res.data
    },

}