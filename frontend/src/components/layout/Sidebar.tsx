import { NavLink } from 'react-router-dom'
import { LayoutDashboard, Users, BookOpen, BarChart2, User, LogOut } from 'lucide-react'
import { useAuth } from '../../hooks'

const navItem = (to: string, icon: React.ReactNode, label: string) => (
    <NavLink
        to={to}
        className={({ isActive }) =>
            `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${isActive
                ? 'bg-blue-600 text-white'
                : 'text-gray-300 hover:bg-gray-700 hover:text-white'
            }`
        }
    >
        {icon}
        {label}
    </NavLink>
)

export const Sidebar = () => {
    const { user, logout, isAdmin, isTrainer } = useAuth()

    return (
        <aside className='w-64 bg-gray-900 min-h-screen flex flex-col'>
            {/* Logo */}
            <div className='px-6 py-5 border-b border-gray-700'>
                <h1 className='text-white font-bold text-xl'>LMS Portal</h1>
                <p className='text-gray-400 text-xs mt-1 capitalize'>{user?.role}</p>
            </div>

            {/* Navigation */}
            <nav className='flex-1 px-3 py-4 space-y-1'>
                {navItem('/dashboard', <LayoutDashboard size={18} />, 'Dashboard')}
                {isAdmin && navItem('/admin/users', <Users size={18} />, 'User Management')}
                {isTrainer && navItem('/courses', <BookOpen size={18} />, 'Courses')}
                {isAdmin && navItem('/reports', <BarChart2 size={18} />, 'Reports')}
                {navItem('/profile', <User size={18} />, 'My Profile')}
            </nav>

            {/* User info + logout */}
            <div className='px-4 py-4 border-t border-gray-700'>
                <p className='text-white text-sm font-medium truncate'>{user?.full_name}</p>
                <p className='text-gray-400 text-xs truncate'>{user?.email}</p>
                <button
                    onClick={logout}
                    className='mt-3 flex items-center gap-2 text-gray-400 hover:text-red-400 text-sm transition-colors w-full'
                >
                    <LogOut size={16} /> Sign out
                </button>
            </div>
        </aside>
    )
}