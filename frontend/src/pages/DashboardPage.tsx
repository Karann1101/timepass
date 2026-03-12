import { useQuery } from '@tanstack/react-query'
import { Users, BookOpen, BarChart2, Award } from 'lucide-react'
import { useAuth } from '../hooks'
import { usersApi } from '../api/users'

const StatCard = ({
    icon, label, value, color,
}: {
    icon: React.ReactNode; label: string; value: string | number; color: string
}) => (
    <div className='bg-white rounded-xl p-6 shadow-sm border border-gray-100'>
        <div className={`inline-flex p-3 rounded-lg ${color} mb-4`}>{icon}</div>
        <p className='text-2xl font-bold text-gray-900'>{value}</p>
        <p className='text-sm text-gray-500 mt-1'>{label}</p>
    </div>
)

export const DashboardPage = () => {
    const { user, isAdmin } = useAuth()

    const { data: usersData } = useQuery({
        queryKey: ['users-count'],
        queryFn: () => usersApi.getAll({ limit: 1 }),
        enabled: isAdmin,
    })

    return (
        <div className='p-8'>
            {/* Welcome header */}
            <div className='mb-8'>
                <h1 className='text-2xl font-bold text-gray-900'>
                    Welcome back, {user?.first_name}! 👋
                </h1>
                <p className='text-gray-500 mt-1'>Here is what is happening in your LMS today.</p>
            </div>

            {/* Stat cards */}
            <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8'>
                {isAdmin && (
                    <StatCard
                        icon={<Users size={22} className='text-blue-600' />}
                        label='Total Users'
                        value={usersData?.total ?? '—'}
                        color='bg-blue-50'
                    />
                )}
                <StatCard
                    icon={<BookOpen size={22} className='text-green-600' />}
                    label='Active Courses'
                    value='0'
                    color='bg-green-50'
                />
                <StatCard
                    icon={<Award size={22} className='text-yellow-600' />}
                    label='Certifications'
                    value='0'
                    color='bg-yellow-50'
                />
                <StatCard
                    icon={<BarChart2 size={22} className='text-purple-600' />}
                    label='Completion Rate'
                    value='0%'
                    color='bg-purple-50'
                />
            </div>

            {/* Info card */}
            <div className='bg-white rounded-xl p-6 shadow-sm border border-gray-100'>
                <h2 className='font-semibold text-gray-900 mb-2'>Your Account</h2>
                <div className='grid grid-cols-2 gap-4 text-sm'>
                    <div><span className='text-gray-500'>Name:</span>     <span className='ml-2 font-medium'>{user?.full_name}</span></div>
                    <div><span className='text-gray-500'>Email:</span>    <span className='ml-2 font-medium'>{user?.email}</span></div>
                    <div><span className='text-gray-500'>Role:</span>     <span className='ml-2 font-medium capitalize'>{user?.role}</span></div>
                    <div><span className='text-gray-500'>Status:</span>   <span className='ml-2 font-medium text-green-600'>Active</span></div>
                </div>
            </div>
        </div>
    )
}