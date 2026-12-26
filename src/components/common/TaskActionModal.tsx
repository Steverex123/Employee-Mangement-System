import { useEffect, useState, type FormEvent } from 'react'
import {
    AlertCircle,
    Eye,
    Flag,
    Loader2,
    Pencil,
    Trash2,
    UserRoundCog,
    X,
} from 'lucide-react'

import { supabase } from '../../lib/supabaseClient'

export type TaskActionMode =
    | 'view'
    | 'edit'
    | 'reassign'
    | 'priority'
    | 'delete'

export type TaskActionTarget = {
    id: string
    title: string
    assignedTo: string | null
    priority: 'Low' | 'Medium' | 'High' | 'Urgent'
    deadline: string
    status?: string
    description?: string
    startDate?: string | null
}

export type TaskActionUpdate = Partial<TaskActionTarget> & {
    id: string
}

type TaskActionModalProps = {
    task: TaskActionTarget
    mode: TaskActionMode
    onClose: () => void
    onUpdated: (update: TaskActionUpdate) => void
    onDeleted: (taskId: string) => void
}

type TaskDetails = {
    id: string
    title: string
    description: string
    priority: TaskActionTarget['priority']
    start_date: string | null
    deadline: string
    status: string
    employee_id: string
}

type EmployeeOption = {
    id: string
    full_name: string
    employee_id: string
}

const inputClass =
    'w-full rounded-lg border border-white/[0.08] bg-[#0C0D10] px-3 py-2.5 text-sm text-white outline-none focus:border-[#BEF050]/50 disabled:cursor-not-allowed disabled:opacity-50'

const modeTitles: Record<TaskActionMode, string> = {
    view: 'Task Details',
    edit: 'Edit Task',
    reassign: 'Reassign Employee',
    priority: 'Change Priority',
    delete: 'Delete Task',
}

const modeIcons = {
    view: Eye,
    edit: Pencil,
    reassign: UserRoundCog,
    priority: Flag,
    delete: Trash2,
}

export default function TaskActionModal({
    task,
    mode,
    onClose,
    onUpdated,
    onDeleted,
}: TaskActionModalProps) {
    const [details, setDetails] = useState<TaskDetails | null>(null)
    const [employees, setEmployees] = useState<EmployeeOption[]>([])
    const [title, setTitle] = useState(task.title)
    const [description, setDescription] = useState(task.description ?? '')
    const [startDate, setStartDate] = useState(task.startDate ?? '')
    const [deadline, setDeadline] = useState(task.deadline)
    const [selectedEmployee, setSelectedEmployee] = useState('')
    const [selectedPriority, setSelectedPriority] =
        useState<TaskActionTarget['priority']>(task.priority)
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')

    useEffect(() => {
        let active = true

        async function loadTask() {
            setLoading(true)
            setError('')

            const { data, error: taskError } = await supabase
                .from('tasks')
                .select(
                    'id, title, description, priority, start_date, deadline, status, employee_id'
                )
                .eq('id', task.id)
                .single()

            if (!active) return

            if (taskError) {
                setError(taskError.message)
                setLoading(false)
                return
            }

            const taskDetails = data as TaskDetails
            setDetails(taskDetails)
            setTitle(taskDetails.title)
            setDescription(taskDetails.description ?? '')
            setStartDate(taskDetails.start_date ?? '')
            setDeadline(taskDetails.deadline)
            setSelectedPriority(taskDetails.priority)
            setSelectedEmployee(taskDetails.employee_id)

            if (mode === 'reassign') {
                const { data: employeeData, error: employeeError } =
                    await supabase
                        .from('employees')
                        .select('id, full_name, employee_id')
                        .eq('role', 'Employee')
                        .order('full_name')

                if (!active) return

                if (employeeError) {
                    setError(employeeError.message)
                    setLoading(false)
                    return
                }

                setEmployees((employeeData ?? []) as EmployeeOption[])
            }

            setLoading(false)
        }

        loadTask()

        return () => {
            active = false
        }
    }, [mode, task.id])

    async function handleEdit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setError('')

        if (!title.trim() || !description.trim() || !deadline) {
            setError('Complete the title, description and deadline.')
            return
        }

        if (startDate && deadline < startDate) {
            setError('The deadline cannot be earlier than the start date.')
            return
        }

        setSaving(true)

        const { error: updateError } = await supabase
            .from('tasks')
            .update({
                title: title.trim(),
                description: description.trim(),
                start_date: startDate || null,
                deadline,
                updated_at: new Date().toISOString(),
            })
            .eq('id', task.id)

        if (updateError) {
            setError(updateError.message)
            setSaving(false)
            return
        }

        onUpdated({
            id: task.id,
            title: title.trim(),
            description: description.trim(),
            startDate: startDate || null,
            deadline,
        })
    }

    async function handleReassign(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setError('')

        if (!selectedEmployee) {
            setError('Select an employee.')
            return
        }

        setSaving(true)

        const { error: updateError } = await supabase
            .from('tasks')
            .update({
                employee_id: selectedEmployee,
                updated_at: new Date().toISOString(),
            })
            .eq('id', task.id)

        if (updateError) {
            setError(updateError.message)
            setSaving(false)
            return
        }

        const employee = employees.find(
            (option) => option.id === selectedEmployee
        )

        onUpdated({
            id: task.id,
            assignedTo: employee?.full_name ?? task.assignedTo,
        })
    }

    async function handlePriority(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setError('')
        setSaving(true)

        const { error: updateError } = await supabase
            .from('tasks')
            .update({
                priority: selectedPriority,
                updated_at: new Date().toISOString(),
            })
            .eq('id', task.id)

        if (updateError) {
            setError(updateError.message)
            setSaving(false)
            return
        }

        onUpdated({
            id: task.id,
            priority: selectedPriority,
        })
    }


    async function handleDelete() {
        setError('')
        setSaving(true)

        const { data, error: deleteError, count } = await supabase
            .from('tasks')
            .delete({ count: 'exact' })
            .eq('id', task.id)
            .select('id')

        if (deleteError) {
            setError(deleteError.message)
            setSaving(false)
            return
        }

        if (!data || data.length === 0 || count === 0) {
            setError(
                'Task was not deleted. Check your Supabase RLS delete policy and permissions.'
            )
            setSaving(false)
            return
        }

        onDeleted(task.id)
    }


    const ModeIcon = modeIcons[mode]

    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
            role="presentation"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !saving) {
                    onClose()
                }
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="task-action-title"
                className="w-full max-w-xl rounded-2xl border border-white/[0.08] bg-[#121419] shadow-2xl"
            >
                <div className="flex items-center justify-between border-b border-white/[0.07] p-5">
                    <div className="flex items-center gap-3">
                        <div className={`rounded-xl p-2.5 ${mode === 'delete'
                                ? 'bg-red-500/10 text-red-400'
                                : 'bg-[#BEF050]/10 text-[#BEF050]'
                            }`}>
                            <ModeIcon size={19} />
                        </div>
                        <div>
                            <h2
                                id="task-action-title"
                                className="font-semibold text-white"
                            >
                                {modeTitles[mode]}
                            </h2>
                            <p className="mt-1 max-w-[320px] truncate text-xs text-gray-500">
                                {task.title}
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        disabled={saving}
                        onClick={onClose}
                        aria-label="Close"
                        className="rounded-lg p-2 text-gray-400 hover:bg-white/[0.06] hover:text-white disabled:opacity-50"
                    >
                        <X size={19} />
                    </button>
                </div>

                <div className="p-5">
                    {loading ? (
                        <div className="flex items-center justify-center gap-3 py-10 text-sm text-gray-400">
                            <Loader2 size={18} className="animate-spin" />
                            Loading task...
                        </div>
                    ) : error ? (
                        <div className="flex items-start gap-3 rounded-lg border border-red-500/20 bg-red-500/[0.07] p-4 text-sm text-red-400">
                            <AlertCircle size={18} className="mt-0.5 shrink-0" />
                            {error}
                        </div>
                    ) : mode === 'view' && details ? (
                        <div className="space-y-5">
                            <div>
                                <p className="text-xs text-gray-500">Title</p>
                                <p className="mt-1 font-medium text-white">
                                    {details.title}
                                </p>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-xs text-gray-500">Priority</p>
                                    <p className="mt-1 text-sm text-gray-200">
                                        {details.priority}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500">Status</p>
                                    <p className="mt-1 text-sm text-gray-200">
                                        {details.status}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500">Start date</p>
                                    <p className="mt-1 text-sm text-gray-200">
                                        {details.start_date ?? 'Not set'}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500">Deadline</p>
                                    <p className="mt-1 text-sm text-gray-200">
                                        {details.deadline}
                                    </p>
                                </div>
                            </div>

                            <div>
                                <p className="text-xs text-gray-500">Description</p>
                                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-300">
                                    {details.description || 'No description'}
                                </p>
                            </div>
                        </div>
                    ) : mode === 'edit' ? (
                        <form onSubmit={handleEdit} className="space-y-4">
                            <div>
                                <label className="mb-2 block text-xs font-medium text-gray-400">
                                    Task title
                                </label>
                                <input
                                    value={title}
                                    onChange={(event) => setTitle(event.target.value)}
                                    disabled={saving}
                                    required
                                    maxLength={150}
                                    className={inputClass}
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="mb-2 block text-xs font-medium text-gray-400">
                                        Start date
                                    </label>
                                    <input
                                        type="date"
                                        value={startDate}
                                        onChange={(event) => setStartDate(event.target.value)}
                                        disabled={saving}
                                        className={inputClass}
                                    />
                                </div>
                                <div>
                                    <label className="mb-2 block text-xs font-medium text-gray-400">
                                        Deadline
                                    </label>
                                    <input
                                        type="date"
                                        value={deadline}
                                        min={startDate || undefined}
                                        onChange={(event) => setDeadline(event.target.value)}
                                        disabled={saving}
                                        required
                                        className={inputClass}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="mb-2 block text-xs font-medium text-gray-400">
                                    Description
                                </label>
                                <textarea
                                    value={description}
                                    onChange={(event) => setDescription(event.target.value)}
                                    disabled={saving}
                                    required
                                    rows={5}
                                    maxLength={3000}
                                    className={`${inputClass} resize-y`}
                                />
                            </div>

                            <div className="flex justify-end gap-3 pt-2">
                                <button
                                    type="button"
                                    disabled={saving}
                                    onClick={onClose}
                                    className="rounded-lg border border-white/10 px-4 py-2.5 text-sm text-gray-300 hover:bg-white/[0.05] disabled:opacity-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="inline-flex items-center gap-2 rounded-lg bg-[#BEF050] px-4 py-2.5 text-sm font-semibold text-[#10120B] hover:bg-[#CDF779] disabled:opacity-50"
                                >
                                    {saving && <Loader2 size={15} className="animate-spin" />}
                                    Save Changes
                                </button>
                            </div>
                        </form>
                    ) : mode === 'reassign' ? (
                        <form onSubmit={handleReassign} className="space-y-5">
                            <div>
                                <label className="mb-2 block text-xs font-medium text-gray-400">
                                    Employee
                                </label>
                                <select
                                    value={selectedEmployee}
                                    onChange={(event) => setSelectedEmployee(event.target.value)}
                                    disabled={saving}
                                    className={inputClass}
                                >
                                    <option value="">Select an employee</option>
                                    {employees.map((employee) => (
                                        <option key={employee.id} value={employee.id}>
                                            {employee.full_name} ({employee.employee_id})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="flex justify-end gap-3">
                                <button
                                    type="button"
                                    disabled={saving}
                                    onClick={onClose}
                                    className="rounded-lg border border-white/10 px-4 py-2.5 text-sm text-gray-300 hover:bg-white/[0.05] disabled:opacity-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="inline-flex items-center gap-2 rounded-lg bg-[#BEF050] px-4 py-2.5 text-sm font-semibold text-[#10120B] hover:bg-[#CDF779] disabled:opacity-50"
                                >
                                    {saving && <Loader2 size={15} className="animate-spin" />}
                                    Reassign
                                </button>
                            </div>
                        </form>
                    ) : mode === 'priority' ? (
                        <form onSubmit={handlePriority} className="space-y-5">
                            <div>
                                <label className="mb-2 block text-xs font-medium text-gray-400">
                                    Priority
                                </label>
                                <select
                                    value={selectedPriority}
                                    onChange={(event) =>
                                        setSelectedPriority(
                                            event.target.value as TaskActionTarget['priority']
                                        )
                                    }
                                    disabled={saving}
                                    className={inputClass}
                                >
                                    <option value="Low">Low</option>
                                    <option value="Medium">Medium</option>
                                    <option value="High">High</option>
                                    <option value="Urgent">Urgent</option>
                                </select>
                            </div>

                            <div className="flex justify-end gap-3">
                                <button
                                    type="button"
                                    disabled={saving}
                                    onClick={onClose}
                                    className="rounded-lg border border-white/10 px-4 py-2.5 text-sm text-gray-300 hover:bg-white/[0.05] disabled:opacity-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="inline-flex items-center gap-2 rounded-lg bg-[#BEF050] px-4 py-2.5 text-sm font-semibold text-[#10120B] hover:bg-[#CDF779] disabled:opacity-50"
                                >
                                    {saving && <Loader2 size={15} className="animate-spin" />}
                                    Update Priority
                                </button>
                            </div>
                        </form>
                    ) : (
                        <div className="space-y-5">
                            <p className="text-sm leading-6 text-gray-300">
                                Delete <span className="font-semibold text-white">{task.title}</span>?
                                This action cannot be undone.
                            </p>

                            <div className="flex justify-end gap-3">
                                <button
                                    type="button"
                                    disabled={saving}
                                    onClick={onClose}
                                    className="rounded-lg border border-white/10 px-4 py-2.5 text-sm text-gray-300 hover:bg-white/[0.05] disabled:opacity-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    disabled={saving}
                                    onClick={handleDelete}
                                    className="inline-flex items-center gap-2 rounded-lg bg-red-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-600 disabled:opacity-50"
                                >
                                    {saving && <Loader2 size={15} className="animate-spin" />}
                                    Delete Task
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
