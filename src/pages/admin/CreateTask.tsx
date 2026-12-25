
import { useEffect, useState } from 'react'
import {
    Plus,
    Trash2,
    ClipboardList,
    UserRound,
    CalendarDays,
    AlertCircle,
    CheckCircle2,
    Loader2,
    Layers3,
} from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'

type Employee = {
    id: string
    full_name: string
    employee_id: string
    department: string | null
    position: string | null
}

type TaskDraft = {
    id: string
    title: string
    description: string
    priority: 'Low' | 'Medium' | 'High' | 'Urgent'
    start_date: string
    deadline: string
}

const createEmptyTask = (): TaskDraft => ({
    id: crypto.randomUUID(),
    title: '',
    description: '',
    priority: 'Medium',
    start_date: new Date().toISOString().split('T')[0],
    deadline: '',
})

const inputClass =
    'w-full rounded-xl border border-white/[0.08] bg-[#0C0D10] px-4 py-3 text-sm text-[#F0F2F4] outline-none transition placeholder:text-[#646970] focus:border-[#BEF050]/50'

const labelClass =
    'mb-2 block text-sm font-medium text-[#D9DCE0]'

export default function CreateTask() {
    const [employees, setEmployees] = useState<Employee[]>([])
    const [selectedEmployee, setSelectedEmployee] = useState('')
    const [tasks, setTasks] = useState<TaskDraft[]>([createEmptyTask()])
    const [loadingEmployees, setLoadingEmployees] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')

    useEffect(() => {
        async function fetchEmployees() {
            const { data, error } = await supabase
                .from('employees')
                .select('id, full_name, employee_id, department, position')
                .eq('role', 'Employee')
                .eq('status', 'Active')
                .order('full_name')

            if (error) {
                setError(error.message)
            } else {
                setEmployees(data ?? [])
            }

            setLoadingEmployees(false)
        }

        fetchEmployees()
    }, [])

    function updateTask(
        id: string,
        field: keyof Omit<TaskDraft, 'id'>,
        value: string
    ) {
        setTasks(current =>
            current.map(task =>
                task.id === id ? { ...task, [field]: value } : task
            )
        )
    }

    function addTask() {
        setTasks(current => [...current, createEmptyTask()])
    }

    function removeTask(id: string) {
        setTasks(current =>
            current.length > 1
                ? current.filter(task => task.id !== id)
                : current
        )
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        setError('')
        setSuccess('')

        if (!selectedEmployee) {
            setError('Please select an employee.')
            return
        }

        if (tasks.some(task => !task.title.trim() || !task.description.trim() || !task.deadline)) {
            setError('Please complete the title, description and deadline for every task.')
            return
        }

        if (tasks.some(task => task.start_date && task.deadline < task.start_date)) {
            setError('A task deadline cannot be earlier than its start date.')
            return
        }

        setSubmitting(true)

        try {
            const {
                data: { user },
                error: authError,
            } = await supabase.auth.getUser()

            if (authError || !user) {
                throw new Error('Your session has expired. Please log in again.')
            }

            const rows = tasks.map(task => ({
                employee_id: selectedEmployee,
                assigned_by: user.id,
                title: task.title.trim(),
                description: task.description.trim(),
                priority: task.priority,
                start_date: task.start_date || null,
                deadline: task.deadline,
                status: 'Pending',
            }))

            const { error: insertError } = await supabase
                .from('tasks')
                .insert(rows)

            if (insertError) throw insertError

            const employeeName = employees.find(
                employee => employee.id === selectedEmployee
            )?.full_name

            setSuccess(
                `${tasks.length} ${tasks.length === 1 ? 'task' : 'tasks'} assigned to ${employeeName}.`
            )

            setTasks([createEmptyTask()])
            setSelectedEmployee('')
        } catch (err) {
            setError(
                err instanceof Error ? err.message : 'Unable to create tasks.'
            )
        } finally {
            setSubmitting(false)
        }
    }

    const selected = employees.find(
        employee => employee.id === selectedEmployee
    )

    return (
        <div className="space-y-6 pb-10 text-[#F0F2F4]">

            <div>
                <h1 className="text-2xl font-semibold">
                    Create Tasks
                </h1>
                <p className="mt-1 text-sm text-[#858990]">
                    Create and assign individual tasks to your employees.
                </p>
            </div>

            {error && (
                <div className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/[0.07] p-4 text-sm text-red-400">
                    <AlertCircle size={18} className="mt-0.5 shrink-0" />
                    {error}
                </div>
            )}

            {success && (
                <div className="flex items-start gap-3 rounded-xl border border-[#BEF050]/20 bg-[#BEF050]/[0.07] p-4 text-sm text-[#BEF050]">
                    <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
                    {success}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">

                <section className="rounded-2xl border border-white/[0.07] bg-[#121419] p-5 sm:p-6">
                    <div className="mb-5 flex items-center gap-3">
                        <div className="rounded-xl bg-[#BEF050]/10 p-2.5 text-[#BEF050]">
                            <UserRound size={20} />
                        </div>
                        <div>
                            <h2 className="font-semibold">Assign Employee</h2>
                            <p className="text-xs text-[#858990]">
                                Select who will receive these tasks.
                            </p>
                        </div>
                    </div>

                    <label className={labelClass}>Employee *</label>

                    <select
                        value={selectedEmployee}
                        onChange={e => setSelectedEmployee(e.target.value)}
                        disabled={loadingEmployees || submitting}
                        required
                        className={inputClass}
                    >
                        <option value="">
                            {loadingEmployees
                                ? 'Loading employees...'
                                : 'Select an employee'}
                        </option>

                        {employees.map(employee => (
                            <option key={employee.id} value={employee.id}>
                                {employee.full_name} ({employee.employee_id})
                            </option>
                        ))}
                    </select>

                    {selected && (
                        <div className="mt-4 flex flex-wrap gap-2">
                            <span className="rounded-lg border border-white/[0.07] bg-white/[0.03] px-3 py-2 text-xs text-[#B7BBC2]">
                                {selected.department || 'No department'}
                            </span>
                            <span className="rounded-lg border border-white/[0.07] bg-white/[0.03] px-3 py-2 text-xs text-[#B7BBC2]">
                                {selected.position || 'No position'}
                            </span>
                        </div>
                    )}
                </section>

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="text-lg font-semibold">Task Details</h2>
                        <p className="mt-1 text-sm text-[#858990]">
                            Each task is independent, even when assigned to the same employee.
                        </p>
                    </div>

                    <span className="rounded-lg border border-white/[0.08] bg-[#121419] px-3 py-2 text-xs text-[#A5A9B0]">
                        {tasks.length} {tasks.length === 1 ? 'Task' : 'Tasks'}
                    </span>
                </div>

                <div className="space-y-8">
                    {tasks.map((task, index) => (
                        <section
                            key={task.id}
                            className="rounded-2xl border border-white/[0.07] bg-[#121419] p-5 sm:p-6"
                        >
                            <div className="mb-5 flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#BEF050]/10 text-sm font-semibold text-[#BEF050]">
                                        {String(index + 1).padStart(2, '0')}
                                    </div>
                                    <div>
                                        <h3 className="font-semibold">
                                            Task {index + 1}
                                        </h3>
                                        <p className="text-xs text-[#858990]">
                                            Individual task assignment
                                        </p>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => removeTask(task.id)}
                                    disabled={tasks.length === 1 || submitting}
                                    className="rounded-lg p-2 text-[#858990] transition hover:bg-red-500/10 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-30"
                                    title="Remove task"
                                >
                                    <Trash2 size={17} />
                                </button>
                            </div>

                            <div className="space-y-6">

                                {/* Task Title */}
                                <div>
                                    <label className={labelClass}>
                                        Task Title *
                                    </label>
                                    <input
                                        value={task.title}
                                        onChange={e => updateTask(task.id, 'title', e.target.value)}
                                        placeholder="Enter task title"
                                        required
                                        maxLength={150}
                                        disabled={submitting}
                                        className={inputClass}
                                    />
                                </div>

                                {/* Priority, Start Date and Deadline */}
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                    <div>
                                        <label className={labelClass}>Priority</label>
                                        <select
                                            value={task.priority}
                                            onChange={e => updateTask(task.id, 'priority', e.target.value)}
                                            disabled={submitting}
                                            className={inputClass}
                                        >
                                            <option value="Low">Low</option>
                                            <option value="Medium">Medium</option>
                                            <option value="High">High</option>
                                            <option value="Urgent">Urgent</option>
                                        </select>
                                    </div>

                                    <div>
                                        <label className={labelClass}>Start Date</label>
                                        <input
                                            type="date"
                                            value={task.start_date}
                                            onChange={e => updateTask(task.id, 'start_date', e.target.value)}
                                            disabled={submitting}
                                            className={inputClass}
                                        />
                                    </div>

                                    <div>
                                        <label className={labelClass}>Deadline *</label>
                                        <input
                                            type="date"
                                            value={task.deadline}
                                            min={task.start_date || undefined}
                                            onChange={e => updateTask(task.id, 'deadline', e.target.value)}
                                            required
                                            disabled={submitting}
                                            className={inputClass}
                                        />
                                    </div>
                                </div>

                                {/* Description */}
                                <div>
                                    <label className={labelClass}>
                                        Description *
                                    </label>
                                    <textarea
                                        value={task.description}
                                        onChange={e => updateTask(task.id, 'description', e.target.value)}
                                        placeholder="Explain what needs to be done and the expected outcome..."
                                        required
                                        rows={5}
                                        maxLength={3000}
                                        disabled={submitting}
                                        className={`${inputClass} resize-y`}
                                    />
                                </div>

                            </div>
                        </section>
                    ))}
                </div>

                <button
                    type="button"
                    onClick={addTask}
                    disabled={submitting}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#BEF050]/30 bg-[#BEF050]/[0.035] px-4 py-4 text-sm font-medium text-[#BEF050] transition hover:border-[#BEF050]/60 hover:bg-[#BEF050]/[0.07] disabled:opacity-50"
                >
                    <Plus size={18} />
                    Add Another Task
                </button>

                <div className="flex flex-col gap-4 rounded-2xl border border-white/[0.07] bg-[#121419] p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-[#BEF050]/10 p-2.5 text-[#BEF050]">
                            <Layers3 size={20} />
                        </div>
                        <div>
                            <p className="text-sm font-medium">
                                Ready to assign?
                            </p>
                            <p className="text-xs text-[#858990]">
                                {tasks.length} tasks will be assigned to one employee.
                            </p>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={submitting || loadingEmployees || employees.length === 0}
                        className="flex items-center justify-center gap-2 rounded-xl bg-[#BEF050] px-6 py-3 text-sm font-semibold text-[#10120B] transition hover:bg-[#CDF779] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {submitting ? (
                            <>
                                <Loader2 size={17} className="animate-spin" />
                                Creating Tasks...
                            </>
                        ) : (
                            <>
                                <ClipboardList size={17} />
                                Create All Tasks
                            </>
                        )}
                    </button>
                </div>
            </form>
        </div>
    )
}
