
import { useEffect, useState } from 'react'
import {
    ClipboardList,
    CalendarDays,
    Loader2,
    AlertCircle,
    CheckCircle2,
} from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'

type Task = {
    id: string
    title: string
    description: string
    priority: 'Low' | 'Medium' | 'High' | 'Urgent'
    status: string
    start_date: string | null
    deadline: string
    created_at: string
}

const inputPriorityStyles: Record<string, string> = {
    High: 'bg-red-500/15 text-red-400 border-red-500/25',
    Urgent: 'bg-red-500/15 text-red-400 border-red-500/25',
    Medium: 'bg-yellow-400/15 text-yellow-300 border-yellow-400/25',
    Low: 'bg-[#BEF050]/15 text-[#BEF050] border-[#BEF050]/25',
}

const statusStyles: Record<string, string> = {
    Pending: 'bg-yellow-400/10 text-yellow-300',
    'In Progress': 'bg-blue-400/10 text-blue-400',
    Submitted: 'bg-purple-400/10 text-purple-400',
    'Revision Required': 'bg-orange-400/10 text-orange-400',
    Completed: 'bg-[#BEF050]/10 text-[#BEF050]',
}

export default function MyTasks() {
    const [tasks, setTasks] = useState<Task[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null)

    useEffect(() => {
        async function fetchTasks() {
            setLoading(true)
            setError('')

            try {
                const {
                    data: { user },
                    error: authError,
                } = await supabase.auth.getUser()

                if (authError || !user) {
                    throw new Error('Please log in again to view your tasks.')
                }

                const { data, error: fetchError } = await supabase
                    .from('tasks')
                    .select('id, title, description, priority, status, start_date, deadline, created_at')
                    .eq('employee_id', user.id)
                    .order('deadline', { ascending: true })

                if (fetchError) throw fetchError

                setTasks(data ?? [])
            } catch (err) {
                setError(
                    err instanceof Error ? err.message : 'Unable to load tasks.'
                )
            } finally {
                setLoading(false)
            }
        }

        fetchTasks()
    }, [])

    async function markAsDone(taskId: string) {
        setUpdatingTaskId(taskId)
        setError('')

        try {
            const {
                data: { user },
                error: authError,
            } = await supabase.auth.getUser()

            if (authError || !user) {
                throw new Error('Your session has expired. Please log in again.')
            }

            const { error: updateError } = await supabase
                .from('tasks')
                .update({
                    status: 'Completed',
                    updated_at: new Date().toISOString(),
                })
                .eq('id', taskId)
                .eq('employee_id', user.id)

            if (updateError) throw updateError

            setTasks(current =>
                current.map(task =>
                    task.id === taskId
                        ? { ...task, status: 'Completed' }
                        : task
                )
            )
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Unable to update task status.'
            )
        } finally {
            setUpdatingTaskId(null)
        }
    }

    function formatDate(date: string | null) {
        if (!date) return 'Not set'

        return new Date(`${date}T00:00:00`).toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        })
    }

    function isOverdue(task: Task) {
        return task.status !== 'Completed' &&
            new Date(`${task.deadline}T23:59:59`) < new Date()
    }

    return (
        <div className="space-y-6 pb-10 text-[#F0F2F4]">

            <div>
                <h1 className="text-2xl font-semibold">My Tasks</h1>
                <p className="mt-1 text-sm text-[#858990]">
                    View and manage your assigned tasks.
                </p>
            </div>

            <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#121419]">

                <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
                    <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-[#BEF050]/10 p-2 text-[#BEF050]">
                            <ClipboardList size={19} />
                        </div>
                        <div>
                            <h2 className="text-sm font-semibold">Assigned Tasks</h2>
                            <p className="text-xs text-[#858990]">
                                {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'} assigned
                            </p>
                        </div>
                    </div>
                </div>

                {error && (
                    <div className="flex items-center gap-3 border-b border-white/[0.07] p-5 text-sm text-red-400">
                        <AlertCircle size={18} className="shrink-0" />
                        {error}
                    </div>
                )}

                {loading ? (
                    <div className="flex items-center justify-center gap-3 p-12 text-sm text-[#858990]">
                        <Loader2 size={19} className="animate-spin" />
                        Loading tasks...
                    </div>
                ) : tasks.length === 0 ? (
                    <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
                        <div className="mb-4 rounded-2xl bg-white/[0.04] p-4 text-[#858990]">
                            <ClipboardList size={28} />
                        </div>
                        <h3 className="font-medium text-[#F0F2F4]">
                            No tasks assigned yet
                        </h3>
                        <p className="mt-1 text-sm text-[#858990]">
                            Tasks assigned to you will appear here.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[1000px] text-left">
                            <thead>
                                <tr className="border-b border-white/[0.07] text-xs text-[#858990]">
                                    <th className="px-5 py-4 font-medium">Task</th>
                                    <th className="px-5 py-4 font-medium">Priority</th>
                                    <th className="px-5 py-4 font-medium">Status</th>
                                    <th className="px-5 py-4 font-medium">Start Date</th>
                                    <th className="px-5 py-4 font-medium">Deadline</th>
                                    <th className="px-5 py-4 font-medium">Action</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-white/[0.05]">
                                {tasks.map(task => (
                                    <tr
                                        key={task.id}
                                        className="transition hover:bg-white/[0.02]"
                                    >
                                        <td className="max-w-[300px] px-5 py-4">
                                            <p className="truncate text-sm font-medium text-[#F0F2F4]">
                                                {task.title}
                                            </p>
                                            <p className="mt-1 truncate text-xs text-[#858990]">
                                                {task.description}
                                            </p>
                                        </td>

                                        <td className="px-5 py-4">
                                            <span className={`inline-flex rounded-lg border px-3 py-1.5 text-xs font-medium ${
                                                inputPriorityStyles[task.priority] ?? inputPriorityStyles.Medium
                                            }`}>
                                                {task.priority}
                                            </span>
                                        </td>

                                        <td className="px-5 py-4">
                                            <span className={`inline-flex rounded-lg px-3 py-1.5 text-xs font-medium ${
                                                statusStyles[task.status] ?? 'bg-white/[0.06] text-[#A5A9B0]'
                                            }`}>
                                                {task.status}
                                            </span>
                                        </td>

                                        <td className="px-5 py-4 text-sm text-[#A5A9B0]">
                                            {formatDate(task.start_date)}
                                        </td>

                                        <td className="px-5 py-4">
                                            <div className={`flex items-center gap-2 text-sm ${
                                                isOverdue(task) ? 'text-red-400' : 'text-[#A5A9B0]'
                                            }`}>
                                                <CalendarDays size={15} />
                                                {formatDate(task.deadline)}
                                                {isOverdue(task) && (
                                                    <span className="text-xs font-medium">
                                                        Overdue
                                                    </span>
                                                )}
                                            </div>
                                        </td>

                                        <td className="px-5 py-4">
                                            {task.status === 'Completed' ? (
                                                <span className="inline-flex items-center gap-2 text-xs font-medium text-[#BEF050]">
                                                    <CheckCircle2 size={16} />
                                                    Done
                                                </span>
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={() => markAsDone(task.id)}
                                                    disabled={updatingTaskId !== null}
                                                    className="inline-flex items-center gap-2 rounded-lg bg-[#BEF050] px-3 py-2 text-xs font-semibold text-[#10120B] transition hover:bg-[#CDF779] disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    {updatingTaskId === task.id ? (
                                                        <>
                                                            <Loader2 size={14} className="animate-spin" />
                                                            Updating...
                                                        </>
                                                    ) : (
                                                        <>
                                                            <CheckCircle2 size={14} />
                                                            Done
                                                        </>
                                                    )}
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    )
}
