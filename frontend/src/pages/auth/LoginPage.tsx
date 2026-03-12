import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useAppDispatch } from '../../hooks'
import { setCredentials } from '../../features/auth/authSlice'
import { authApi } from '../../api/auth'
import { Button } from '../../components/ui'
import { BookOpen, Mail, Lock, ArrowRight, ShieldCheck } from 'lucide-react'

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
        <div className="min-h-screen flex bg-gray-50">
            {/* Left Side: Login Form */}
            <div className="flex-1 flex flex-col justify-center py-12 px-4 sm:px-6 lg:flex-none lg:px-20 xl:px-24 w-full lg:w-1/2 relative bg-white lg:bg-transparent z-10">
                <div className="absolute inset-0 bg-white/60 lg:bg-transparent backdrop-blur-md lg:backdrop-blur-none z-0"></div>
                
                <div className="mx-auto w-full max-w-sm lg:w-96 relative z-10">
                    <div className="flex items-center gap-3 mb-8">
                        <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/30">
                            <BookOpen className="text-white w-6 h-6" />
                        </div>
                        <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">LMS Portal</h2>
                    </div>

                    <div className="mb-8">
                        <h3 className="text-2xl font-bold text-gray-900">Welcome back</h3>
                        <p className="mt-2 text-sm text-gray-600">
                            Please enter your details to sign in.
                        </p>
                    </div>

                    {error && (
                        <div className="mb-6 p-4 bg-red-50/50 border border-red-100 rounded-xl flex items-center gap-3 text-red-700 text-sm">
                            <ShieldCheck className="w-5 h-5 text-red-500" />
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Email address</label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <Mail className="h-5 w-5 text-gray-400" />
                                </div>
                                <input
                                    {...register('email')}
                                    type="email"
                                    placeholder="admin@lms.com"
                                    className="block w-full pl-10 pr-3 py-3 border border-gray-200 rounded-xl text-sm 
                                             bg-gray-50/50 focus:bg-white transition-colors duration-200
                                             focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                                />
                            </div>
                            {errors.email && <p className="mt-2 text-xs text-red-500">{errors.email.message}</p>}
                        </div>

                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <label className="block text-sm font-medium text-gray-700">Password</label>
                                <a href="#" className="text-sm font-medium text-blue-600 hover:text-blue-500 transition-colors">
                                    Forgot password?
                                </a>
                            </div>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <Lock className="h-5 w-5 text-gray-400" />
                                </div>
                                <input
                                    {...register('password')}
                                    type="password"
                                    placeholder="••••••••"
                                    className="block w-full pl-10 pr-3 py-3 border border-gray-200 rounded-xl text-sm 
                                             bg-gray-50/50 focus:bg-white transition-colors duration-200
                                             focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                                />
                            </div>
                            {errors.password && <p className="mt-2 text-xs text-red-500">{errors.password.message}</p>}
                        </div>

                        <Button 
                            type="submit" 
                            loading={isSubmitting} 
                            className="w-full flex justify-center items-center gap-2 py-3 rounded-xl shadow-md shadow-blue-500/20 transition-all duration-200"
                            size="lg"
                        >
                            {isSubmitting ? 'Signing in...' : 'Sign In'}
                            {!isSubmitting && <ArrowRight className="w-4 h-4 ml-1" />}
                        </Button>
                    </form>

                    <p className="text-center text-sm text-gray-500 mt-8">
                        LMS Training System &copy; {new Date().getFullYear()}
                    </p>
                </div>
            </div>

            {/* Right Side: Visual/Banner */}
            <div className="hidden lg:block relative w-0 flex-1 overflow-hidden bg-blue-600">
                <div className="absolute inset-0 bg-gradient-to-br from-blue-600 via-indigo-700 to-purple-800 opacity-90 mix-blend-multiply" />
                
                {/* Abstract pattern / decorative elements */}
                <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, rgba(255,255,255,0.15) 1px, transparent 0)', backgroundSize: '32px 32px' }}></div>
                <div className="absolute -top-24 -right-24 w-96 h-96 bg-white/10 rounded-full blur-3xl"></div>
                <div className="absolute bottom-0 left-0 w-full h-1/2 bg-gradient-to-t from-black/20 to-transparent"></div>
                
                <div className="relative h-full flex flex-col justify-center px-16 xl:px-24">
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 w-fit mb-8">
                        <span className="flex w-2 h-2 rounded-full bg-green-400 animate-pulse"></span>
                        <span className="text-white/90 text-sm font-medium">System Online</span>
                    </div>
                    
                    <h2 className="text-4xl md:text-5xl font-extrabold text-white leading-tight mb-6">
                        Empower your <br/>
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-200 to-white">learning journey.</span>
                    </h2>
                    
                    <p className="text-lg text-blue-100 max-w-lg mb-12 leading-relaxed">
                        Access all your training materials, track progress, and unlock new skills with our integrated Learning Management System.
                    </p>

                    <div className="grid grid-cols-2 gap-6 max-w-lg">
                        <div className="bg-white/10 backdrop-blur-md border border-white/10 rounded-2xl p-6 hover:bg-white/20 transition-colors">
                            <div className="text-3xl font-bold text-white mb-1">10k+</div>
                            <div className="text-sm text-blue-200">Active Learners</div>
                        </div>
                        <div className="bg-white/10 backdrop-blur-md border border-white/10 rounded-2xl p-6 hover:bg-white/20 transition-colors">
                            <div className="text-3xl font-bold text-white mb-1">500+</div>
                            <div className="text-sm text-blue-200">Courses Available</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}