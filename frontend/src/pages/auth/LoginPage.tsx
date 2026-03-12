import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useAppDispatch } from '../../hooks'
import { setCredentials } from '../../features/auth/authSlice'
import { authApi } from '../../api/auth'
import { Button } from '../../components/ui'
import { BookOpen } from 'lucide-react'

const schema = z.object({
    email: z.string().email('Enter a valid email'),
    password: z.string().min(1, 'Password is required'),
})
type FormValues = z.infer<typeof schema>

export const LoginPage = () => {
    const dispatch = useAppDispatch()
    const navigate = useNavigate()
    const [error, setError] = useState<string | null>(null)

    const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormValues>({
        resolver: zodResolver(schema),
    })

    const onSubmit = async (data: FormValues) => {
        try {
            setError(null)
            const res = await authApi.login(data)
            dispatch(setCredentials(res))
            navigate('/dashboard')
        } catch (err: any) {
            setError(err?.response?.data?.detail || 'Login failed. Please try again.')
        }
    }

    return (
        <div className='min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4'>
            <div className='bg-white rounded-2xl shadow-xl w-full max-w-md p-8'>

                {/* Header */}
                <div className='text-center mb-8'>
                    <div className='inline-flex items-center justify-center w-14 h-14 bg-blue-600 rounded-xl mb-4'>
                        <BookOpen className='text-white' size={28} />
                    </div>
                    <h1 className='text-2xl font-bold text-gray-900'>LMS Portal</h1>
                    <p className='text-gray-500 text-sm mt-1'>Sign in to your account</p>
                </div>

                {/* Error alert */}
                {error && (
                    <div className='mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm'>
                        {error}
                    </div>
                )}

                {/* Form */}
                <form onSubmit={handleSubmit(onSubmit)} className='space-y-4'>
                    <div>
                        <label className='text-sm font-medium text-gray-700'>Email</label>
                        <input
                            {...register('email')}
                            type='email'
                            placeholder='admin@lms.com'
                            className='mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg text-sm
                         focus:outline-none focus:ring-2 focus:ring-blue-500'
                        />
                        {errors.email && <p className='mt-1 text-xs text-red-500'>{errors.email.message}</p>}
                    </div>

                    <div>
                        <label className='text-sm font-medium text-gray-700'>Password</label>
                        <input
                            {...register('password')}
                            type='password'
                            placeholder='••••••••'
                            className='mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg text-sm
                         focus:outline-none focus:ring-2 focus:ring-blue-500'
                        />
                        {errors.password && <p className='mt-1 text-xs text-red-500'>{errors.password.message}</p>}
                    </div>

                    <Button type='submit' loading={isSubmitting} className='w-full mt-2' size='lg'>
                        {isSubmitting ? 'Signing in...' : 'Sign In'}
                    </Button>
                </form>

                <p className='text-center text-xs text-gray-400 mt-6'>
                    LMS Training System &copy; 2024
                </p>
            </div>
        </div>
    )
}