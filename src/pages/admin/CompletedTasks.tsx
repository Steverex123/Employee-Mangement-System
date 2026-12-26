
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'

import KPIGrid, { type KPIItem } from '../../components/common/KPIGrid'
import DataTable, { type TableColumn, type TableFilter } from '../../components/common/DataTable'
import TableActionButton from '../../components/common/TableActionButton'
import TaskActionModal from '../../components/common/TaskActionModal'

import {
    CheckCircle2,
    CalendarCheck,
    CalendarDays,
    Clock,
    Trash2,
} from 'lucide-react'

type TaskPriority = 'High' | 'Medium' | 'Low' | 'Urgent'

type Task = {
    id: string
    title: string
    assignedTo: string | null
    priority: TaskPriority
    deadline: string
    completedAt: string
}

const priorityStyles: Record<TaskPriority, string> = {
    High: 'bg-red-500/10 text-red-400 border-red-500/20',
    Urgent: 'bg-red-500/10 text-red-400 border-red-500/20',
    Medium: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
    Low: 'bg-[#BEF050]/10 text-[#BEF050] border-[#BEF050]/20',
}

const formatDate = (date: string) =>
    new Date(date).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    })

const isSameDay = (first: string, second: Date) => {
    const date = new Date(first)

    return (
        date.getFullYear() === second.getFullYear() &&
        date.getMonth() === second.getMonth() &&
        date.getDate() === second.getDate()
    )
}

const isThisWeek = (dateString: string) => {
    const date = new Date(dateString)
    const today = new Date()

    const startOfWeek = new Date(today)
    startOfWeek.setDate(today.getDate() - ((today.getDay() + 6) % 7))
    startOfWeek.setHours(0, 0, 0, 0)

    const endOfWeek = new Date(startOfWeek)
    endOfWeek.setDate(startOfWeek.getDate() + 7)

    return date >= startOfWeek && date < endOfWeek
}

const CompletedTasks = () => {
    const [tasks, setTasks] = useState<Task[]>([])
    const [loading, setLoading] = useState(true)
    const [taskToDelete, setTaskToDelete] = useState<Task | null>(null)

    useEffect(() => {
        const fetchCompletedTasks = async () => {
            setLoading(true)

            const { data: completedTasks, error: taskError } = await supabase
                .from('tasks')
                .select('id, title, employee_id, priority, deadline, completed_at, updated_at')
                .eq('status', 'Completed')
                .order('completed_at', { ascending: false })

            if (taskError) {
                console.error('Error loading completed tasks:', taskError)
                setLoading(false)
                return
            }

            const { data: employees, error: employeeError } = await supabase
                .from('employees')
                .select('id, full_name')

            if (employeeError) {
                console.error('Error loading employees:', employeeError)
                setLoading(false)
                return
            }

            const employeeNames = new Map(
                employees.map((employee) => [employee.id, employee.full_name])
            )

            const formattedTasks: Task[] = (completedTasks ?? []).map((task) => ({
                id: task.id,
                title: task.title,
                assignedTo: employeeNames.get(task.employee_id) ?? 'Unknown',
                priority: task.priority as TaskPriority,
                deadline: task.deadline,
                completedAt: task.completed_at ?? task.updated_at,
            }))

            setTasks(formattedTasks)
            setLoading(false)
        }

        fetchCompletedTasks()

        window.addEventListener('tasks-updated', fetchCompletedTasks)

        return () => {
            window.removeEventListener('tasks-updated', fetchCompletedTasks)
        }
    }, [])

    const today = new Date()

    const completedToday = tasks.filter(
        (task) => isSameDay(task.completedAt, today)
    ).length

    const completedThisWeek = tasks.filter(
        (task) => isThisWeek(task.completedAt)
    ).length

    const completedOnTime = tasks.filter(
        (task) => new Date(task.completedAt) <= new Date(task.deadline)
    ).length

    const kpis: KPIItem[] = [
        {
            title: 'Total Completed',
            value: tasks.length,
            description: 'Successfully finished',
            icon: CheckCircle2,
            color: '#BEF050',
        },
        {
            title: 'Completed Today',
            value: completedToday,
            description: 'Finished today',
            icon: CalendarCheck,
            color: '#6C91D9',
        },
        {
            title: 'This Week',
            value: completedThisWeek,
            description: 'Finished this week',
            icon: CalendarDays,
            color: '#A78BFA',
        },
        {
            title: 'Completed On Time',
            value: completedOnTime,
            description: 'Before or on deadline',
            icon: Clock,
            color: '#BEF050',
        },
    ]

    const columns: TableColumn<Task>[] = [
        {
            key: 'title',
            label: 'Task',
            sortValue: (task) => task.title,
            render: (task) => (
                <span className="font-medium text-[#E5E7EB]">
                    {task.title}
                </span>
            ),
        },
        {
            key: 'assignedTo',
            label: 'Completed By',
            sortValue: (task) => task.assignedTo ?? '',
            render: (task) => task.assignedTo ?? 'Unknown',
        },
        {
            key: 'priority',
            label: 'Priority',
            render: (task) => (
                <span className={`rounded-md border px-2 py-1 text-[10px] ${priorityStyles[task.priority]}`}>
                    {task.priority}
                </span>
            ),
        },
        {
            key: 'deadline',
            label: 'Deadline',
            sortValue: (task) => new Date(task.deadline).getTime(),
            render: (task) => formatDate(task.deadline),
        },
        {
            key: 'completedAt',
            label: 'Completed Date',
            sortValue: (task) => new Date(task.completedAt).getTime(),
            render: (task) => formatDate(task.completedAt),
        },
        {
            key: 'completionStatus',
            label: 'Completion',
            render: (task) => {
                const onTime =
                    new Date(task.completedAt) <= new Date(task.deadline)

                return (
                    <span className={`rounded-md px-2 py-1 text-[10px] ${onTime
                        ? 'bg-[#BEF050]/10 text-[#BEF050]'
                        : 'bg-red-500/10 text-red-400'
                        }`}>
                        {onTime ? 'On Time' : 'Late'}
                    </span>
                )
            },
        },
        {
            key: 'actions',
            label: 'Actions',
            align: 'center',
            render: (task) => (
                <TableActionButton
                    label="Delete Task"
                    icon={Trash2}
                    danger
                    onClick={() => setTaskToDelete(task)}
                />
            ),
        },
    ]

    const filters: TableFilter<Task>[] = [
        {
            label: 'Priorities',
            options: [
                { label: 'High', value: 'High' },
                { label: 'Urgent', value: 'Urgent' },
                { label: 'Medium', value: 'Medium' },
                { label: 'Low', value: 'Low' },
            ],
            matches: (task, value) => task.priority === value,
        },
        {
            label: 'Employees',
            options: [
                ...Array.from(
                    new Set(
                        tasks
                            .map((task) => task.assignedTo)
                            .filter((name): name is string => Boolean(name))
                    )
                ).map((name) => ({ label: name, value: name })),
            ],
            matches: (task, value) => task.assignedTo === value,
        },
    ]

    return (
        <div className="w-full space-y-5 sm:space-y-6">

            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-xl font-semibold tracking-tight text-[#F0F2F4] sm:text-2xl">
                        Completed Tasks
                    </h1>

                    <p className="mt-1 text-xs text-[#858990] sm:text-sm">
                        Review completed work and monitor team productivity.
                    </p>
                </div>

                <div className="flex items-center gap-2 rounded-lg border border-white/[0.07] bg-[#121419] px-3 py-2">
                    <CheckCircle2 size={15} className="text-[#BEF050]" />
                    <span className="text-xs text-[#A1A5AD]">
                        Task Management
                    </span>
                </div>
            </div>

            <KPIGrid items={kpis} />

            <DataTable<Task>
                title="All Completed Tasks"
                data={tasks}
                columns={columns}
                filters={filters}
                getRowKey={(task) => task.id}
                searchText={(task) => `${task.title} ${task.assignedTo ?? ''}`}
                searchPlaceholder="Search completed tasks or employees..."
                emptyTitle={loading ? 'Loading completed tasks...' : 'No completed tasks found'}
                emptyDescription={loading ? 'Please wait.' : 'Tasks marked as Done by employees will appear here.'}
            />

            {taskToDelete && (
                <TaskActionModal
                    task={taskToDelete}
                    mode="delete"
                    onClose={() => setTaskToDelete(null)}
                    onUpdated={() => undefined}
                    onDeleted={(taskId) => {
                        setTasks((current) =>
                            current.filter((task) => task.id !== taskId)
                        )
                        setTaskToDelete(null)
                    }}
                />
            )}
        </div>
    )
}

export default CompletedTasks
