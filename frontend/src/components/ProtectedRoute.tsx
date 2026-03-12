import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../hooks'
import type { UserRole } from '../types'

interface Props {
    allowedRoles?: UserRole[]
}

export const ProtectedRoute = ({ allowedRoles }: Props) => {
    const { isAuthenticated, user } = useAuth()

    if (!isAuthenticated) {
        return <Navigate to='/login' replace />
    }

    if (allowedRoles && user && !allowedRoles.includes(user.role)) {
        return (
            <div className='min-h-screen flex items-center justify-center bg-gray-50'>
                <div className='text-center'>
                    <h1 className='text-6xl font-bold text-red-500'>403</h1>
                    <p className='mt-2 text-xl text-gray-600'>Access Denied</p>
                    <p className='mt-1 text-gray-500'>You do not have permission to view this page.</p>
                </div>
            </div>
        )
    }

    return <Outlet />
}