import { useAppSelector, useAppDispatch } from './'
import { logout } from '../features/auth/authSlice'
import { authApi } from '../api/auth'
import type { RootState } from '../app/store'

export const useAuth = () => {
    const dispatch = useAppDispatch()
    const auth = useAppSelector((state: RootState) => state.auth)

    const handleLogout = async () => {
        try {
            if (auth.refreshToken) {
                await authApi.logout(auth.refreshToken)
            }
        } catch {
            // Logout locally even if API call fails
        } finally {
            dispatch(logout())
        }
    }

    return {
        user: auth.user,
        isAuthenticated: auth.isAuthenticated,
        isAdmin: auth.user?.role === 'admin',
        isTrainer: auth.user?.role === 'trainer' || auth.user?.role === 'admin',
        logout: handleLogout,
    }
}