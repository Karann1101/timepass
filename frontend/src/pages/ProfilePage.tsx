import { useAuth } from '../hooks'
import { Badge } from '../components/ui'
import type { UserRole } from '../types'

const roleBadge = (role: UserRole) => {
    const map = { admin: 'danger', trainer: 'info', trainee: 'success' } as const
    return <Badge variant={map[role]}>{role}</Badge>
}

export const ProfilePage = () => {
    const { user } = useAuth()
    if (!user) return null

    return (
        <div className='p-8 max-w-2xl'>
            <h1 className='text-2xl font-bold text-gray-900 mb-6'>My Profile</h1>
            <div className='bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden'>
                <div className='bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-8'>
                    <div className='w-16 h-16 bg-white/20 rounded-full flex items-center justify-center text-white text-2xl font-bold'>
                        {user.first_name[0]}{user.last_name[0]}
                    </div>
                    <h2 className='text-white text-xl font-bold mt-3'>{user.full_name}</h2>
                    <p className='text-blue-100 text-sm'>{user.email}</p>
                </div>
                <div className='px-6 py-4 space-y-4'>
                    {[
                        ['Role', roleBadge(user.role)],
                        ['Department', user.department ?? 'Not assigned'],
                        ['Status', <Badge variant={user.is_active ? 'success' : 'gray'}>{user.is_active ? 'Active' : 'Inactive'}</Badge>],
                        ['Member since', new Date(user.created_at).toLocaleDateString()],
                    ].map(([label, value]) => (
                        <div key={String(label)} className='flex items-center justify-between py-2 border-b border-gray-50 last:border-0'>
                            <span className='text-sm text-gray-500'>{label}</span>
                            <span className='text-sm font-medium'>{value}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}