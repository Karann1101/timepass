import { X } from 'lucide-react'
import type { ReactNode } from 'react'

interface Props {
    isOpen: boolean
    onClose: () => void
    title: string
    children: ReactNode
}

export const Modal = ({ isOpen, onClose, title, children }: Props) => {
    if (!isOpen) return null
    return (
        <div className='fixed inset-0 z-50 flex items-center justify-center'>
            <div className='absolute inset-0 bg-black/50' onClick={onClose} />
            <div className='relative bg-white rounded-xl shadow-xl w-full max-w-md mx-4 z-10'>
                <div className='flex items-center justify-between px-6 py-4 border-b'>
                    <h2 className='text-lg font-semibold text-gray-900'>{title}</h2>
                    <button onClick={onClose} className='text-gray-400 hover:text-gray-600'>
                        <X size={20} />
                    </button>
                </div>
                <div className='px-6 py-4'>{children}</div>
            </div>
        </div>
    )
}