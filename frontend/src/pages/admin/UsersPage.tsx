import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { UserPlus, Search } from 'lucide-react'
import { usersApi } from '../../api/users'
import { Button, Badge, Modal, Input } from '../../components/ui'
import type { UserRole } from '../../types'

// ─── Create user form schema ──────────────────────────────────────────────
const schema = z.object({
    email: z.string().email('Valid email required'),
    password: z.string().min(8, 'Minimum 8 characters'),
    first_name: z.string().min(1, 'Required'),
    last_name: z.string().min(1, 'Required'),
    role: z.enum(['admin', 'trainer', 'trainee']),
    department: z.string().optional(),
})
type FormValues = z.infer<typeof schema>

// ─── Role badge helper ────────────────────────────────────────────────────
const roleBadge = (role: UserRole) => {
    const map = { admin: 'danger', trainer: 'info', trainee: 'success' } as const
    return <Badge variant={map[role]}>{role}</Badge>
}

export const UsersPage = () => {
    const queryClient = useQueryClient()
    const [search, setSearch] = useState('')
    const [modalOpen, setModal] = useState(false)

    // Fetch users
    const { data, isLoading } = useQuery({
        queryKey: ['users'],
        queryFn: () => usersApi.getAll({ limit: 100 }),
    })

    // Create user mutation
    const createMutation = useMutation({
        mutationFn: usersApi.create,
        onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['users'] }); setModal(false) },
    })

    // Deactivate user mutation
    const deactivateMutation = useMutation({
        mutationFn: (id: string) => usersApi.deactivate(id),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['users'] }),
    })

    const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FormValues>({
        resolver: zodResolver(schema),
        defaultValues: { role: 'trainee' },
    })

    const onSubmit = (data: FormValues) => createMutation.mutate(data)

    // Filter by search
    const filtered = (data?.users ?? []).filter((u) =>
        u.full_name.toLowerCase().includes(search.toLowerCase()) ||
        u.email.toLowerCase().includes(search.toLowerCase())
    )

    return (
        <div className='p-8'>
            {/* Header */}
            <div className='flex items-center justify-between mb-6'>
                <div>
                    <h1 className='text-2xl font-bold text-gray-900'>User Management</h1>
                    <p className='text-gray-500 text-sm mt-1'>{data?.total ?? 0} total users</p>
                </div>
                <Button onClick={() => { reset(); setModal(true) }}>
                    <UserPlus size={16} /> Add User
                </Button>
            </div>

            {/* Search bar */}
            <div className='relative mb-4 max-w-sm'>
                <Search size={16} className='absolute left-3 top-1/2 -translate-y-1/2 text-gray-400' />
                <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder='Search by name or email...'
                    className='w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm
                     focus:outline-none focus:ring-2 focus:ring-blue-500'
                />
            </div>

            {/* Table */}
            <div className='bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden'>
                {isLoading ? (
                    <div className='p-12 text-center text-gray-400'>Loading users...</div>
                ) : (
                    <table className='w-full text-sm'>
                        <thead className='bg-gray-50 border-b border-gray-100'>
                            <tr>
                                {['Name', 'Email', 'Role', 'Department', 'Status', 'Actions'].map((h) => (
                                    <th key={h} className='px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide'>
                                        {h}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className='divide-y divide-gray-50'>
                            {filtered.map((user) => (
                                <tr key={user.id} className='hover:bg-gray-50 transition-colors'>
                                    <td className='px-4 py-3 font-medium text-gray-900'>{user.full_name}</td>
                                    <td className='px-4 py-3 text-gray-500'>{user.email}</td>
                                    <td className='px-4 py-3'>{roleBadge(user.role)}</td>
                                    <td className='px-4 py-3 text-gray-500'>{user.department ?? '—'}</td>
                                    <td className='px-4 py-3'>
                                        <Badge variant={user.is_active ? 'success' : 'gray'}>
                                            {user.is_active ? 'Active' : 'Inactive'}
                                        </Badge>
                                    </td>
                                    <td className='px-4 py-3'>
                                        {user.is_active && (
                                            <Button
                                                variant='danger'
                                                size='sm'
                                                loading={deactivateMutation.isPending}
                                                onClick={() => {
                                                    if (confirm(`Deactivate ${user.full_name}?`)) {
                                                        deactivateMutation.mutate(user.id)
                                                    }
                                                }}
                                            >
                                                Deactivate
                                            </Button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                            {filtered.length === 0 && (
                                <tr><td colSpan={6} className='px-4 py-12 text-center text-gray-400'>No users found</td></tr>
                            )}
                        </tbody>
                    </table>
                )}
            </div>

            {/* Create User Modal */}
            <Modal isOpen={modalOpen} onClose={() => setModal(false)} title='Create New User'>
                <form onSubmit={handleSubmit(onSubmit)} className='space-y-4'>
                    <div className='grid grid-cols-2 gap-3'>
                        <Input label='First Name' {...register('first_name')} error={errors.first_name?.message} />
                        <Input label='Last Name'  {...register('last_name')} error={errors.last_name?.message} />
                    </div>
                    <Input label='Email'      {...register('email')} type='email' error={errors.email?.message} />
                    <Input label='Password'   {...register('password')} type='password' error={errors.password?.message} />
                    <Input label='Department' {...register('department')} placeholder='Optional' />
                    <div>
                        <label className='text-sm font-medium text-gray-700'>Role</label>
                        <select
                            {...register('role')}
                            className='mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg text-sm
                         focus:outline-none focus:ring-2 focus:ring-blue-500'
                        >
                            <option value='trainee'>Trainee</option>
                            <option value='trainer'>Trainer</option>
                            <option value='admin'>Admin</option>
                        </select>
                    </div>
                    {createMutation.error && (
                        <p className='text-sm text-red-500'>
                            {(createMutation.error as any)?.response?.data?.detail ?? 'Error creating user'}
                        </p>
                    )}
                    <div className='flex gap-3 pt-2'>
                        <Button type='submit' loading={isSubmitting} className='flex-1'>Create User</Button>
                        <Button type='button' variant='secondary' onClick={() => setModal(false)} className='flex-1'>
                            Cancel
                        </Button>
                    </div>
                </form>
            </Modal>
        </div>
    )
}