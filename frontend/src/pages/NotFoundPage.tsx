import { Link } from 'react-router-dom'

export const NotFoundPage = () => (
    <div className='min-h-screen flex items-center justify-center bg-gray-50'>
        <div className='text-center'>
            <h1 className='text-8xl font-bold text-gray-200'>404</h1>
            <p className='text-xl text-gray-600 mt-4'>Page not found</p>
            <Link to='/dashboard' className='mt-6 inline-block text-blue-600 hover:underline'>
                Go to Dashboard
            </Link>
        </div>
    </div>
)