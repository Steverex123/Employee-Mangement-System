import KPIGrid, { type KPIItem } from '../../components/common/KPIGrid'
import DataTable, { type TableColumn, type TableFilter } from '../../components/common/DataTable'
import TableActionButton from '../../components/common/TableActionButton'
import TaskActionModal, {
    type TaskActionMode,
    type TaskActionUpdate,
} from '../../components/common/TaskActionModal'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'

import {
    ClipboardList,
    Clock,
    CalendarDays,
    Flag,
    Eye,
    Pencil,
    UserRoundCog,
    Trash2,
} from 'lucide-react'

type TaskPriority = 'High' | 'Medium' | 'Low' | 'Urgent'

type Task = {
    id: string
    title: string
    assignedTo: string | null
    priority: TaskPriority
    createdAt: string
    deadline: string
}


const priorityStyles: Record<TaskPriority, string> = {
    High: 'bg-red-500/10 text-red-400 border-red-500/20',
    Medium: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
    Low: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    Urgent: 'bg-red-500/10 text-red-400 border-red-500/20',
}

const formatDate = (date: string) =>
    new Date(date).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    })

const getDaysWaiting = (createdAt: string) => {
    const created = new Date(createdAt)
    const today = new Date()

    created.setHours(0, 0, 0, 0)
    today.setHours(0, 0, 0, 0)

    return Math.floor(
        (today.getTime() - created.getTime()) / (1000 * 60 * 60 * 24)
    )
}

const PendingTasks = () => {
    const [tasks, setTasks] = useState<Task[]>([])
    const [loading, setLoading] = useState(true)
    const [selectedTask, setSelectedTask] = useState<Task | null>(null)
    const [taskAction, setTaskAction] = useState<TaskActionMode | null>(null)

    useEffect(() => {
        const fetchPendingTasks = async () => {
            const { data: pendingTasks, error } = await supabase
                .from('tasks')
                .select('id, title, employee_id, priority, created_at, deadline')
                .eq('status', 'Pending')
                .order('created_at', { ascending: false })

            if (error) {
                console.error('Error loading pending tasks:', error)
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
                (employees ?? []).map((employee) => [
                    employee.id,
                    employee.full_name,
                ])
            )

            setTasks(
                (pendingTasks ?? []).map((task) => ({
                    id: task.id,
                    title: task.title,
                    assignedTo: employeeNames.get(task.employee_id) ?? 'Unknown',
                    priority: task.priority as TaskPriority,
                    createdAt: task.created_at,
                    deadline: task.deadline,
                }))
            )

            setLoading(false)
        }

        fetchPendingTasks()
        window.addEventListener('tasks-updated', fetchPendingTasks)

        return () => {
            window.removeEventListener('tasks-updated', fetchPendingTasks)
        }
    }, [])
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const totalPending = tasks.length

    const waitingDays = tasks.filter(
        (task) => getDaysWaiting(task.createdAt) >= 3
    ).length

    const createdToday = tasks.filter((task) => {
        const created = new Date(task.createdAt)
        created.setHours(0, 0, 0, 0)
        return created.getTime() === today.getTime()
    }).length

    const highPriority = tasks.filter(
        (task) => task.priority === 'High'
    ).length

    const kpis: KPIItem[] = [
        {
            title: 'Total Pending',
            value: totalPending,
            description: 'Waiting to be started',
            icon: ClipboardList,
            color: '#BEF050',
        },
        {
            title: 'Waiting 3+ Days',
            value: waitingDays,
            description: 'Sitting in backlog',
            icon: Clock,
            color: '#D6A64C',
        },
        {
            title: 'Created Today',
            value: createdToday,
            description: 'New pending tasks',
            icon: CalendarDays,
            color: '#6C91D9',
        },
        {
            title: 'High Priority',
            value: highPriority,
            description: 'Pending high-priority work',
            icon: Flag,
            color: '#E46D6D',
        },
    ]

    const handleTaskUpdated = (update: TaskActionUpdate) => {
        setTasks((current) =>
            current.map((task) =>
                task.id === update.id ? { ...task, ...update } : task
            )
        )
        setSelectedTask(null)
        setTaskAction(null)
    }

    const handleTaskDeleted = (taskId: string) => {
        setTasks((current) =>
            current.filter((task) => task.id !== taskId)
        )

        window.dispatchEvent(new Event('tasks-updated'))

        setSelectedTask(null)
        setTaskAction(null)
    }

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
            label: 'Assigned To',
            sortValue: (task) => task.assignedTo ?? '',
            render: (task) => task.assignedTo ?? 'Unassigned',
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
            key: 'createdAt',
            label: 'Created Date',
            sortValue: (task) => new Date(task.createdAt).getTime(),
            render: (task) => formatDate(task.createdAt),
        },
        {
            key: 'waiting',
            label: 'Waiting Duration',
            sortValue: (task) => getDaysWaiting(task.createdAt),
            render: (task) => {
                const days = getDaysWaiting(task.createdAt)

                return (
                    <span className={days >= 3 ? 'text-yellow-400' : 'text-[#A1A5AD]'}>
                        {days === 0 ? 'Today' : `${days} days`}
                    </span>
                )
            },
        },
        {
            key: 'deadline',
            label: 'Deadline',
            sortValue: (task) => new Date(task.deadline).getTime(),
            render: (task) => formatDate(task.deadline),
        },
        {
            key: 'actions',
            label: 'Actions',
            align: 'center',
            render: (task) => (
                <div className="flex items-center justify-center gap-1.5">
                    <TableActionButton
                        label="View Details"
                        icon={Eye}
                        onClick={() => {
                            setSelectedTask(task)
                            setTaskAction('view')
                        }}
                    />
                    <TableActionButton
                        label="Edit Task"
                        icon={Pencil}
                        onClick={() => {
                            setSelectedTask(task)
                            setTaskAction('edit')
                        }}
                    />
                    <TableActionButton
                        label="Assign Employee"
                        icon={UserRoundCog}
                        onClick={() => {
                            setSelectedTask(task)
                            setTaskAction('reassign')
                        }}
                    />
                    <TableActionButton
                        label="Delete Task"
                        icon={Trash2}
                        danger
                        onClick={() => {
                            setSelectedTask(task)
                            setTaskAction('delete')
                        }}
                    />
                </div>
            ),
        },
    ]

    const filters: TableFilter<Task>[] = [
        {
            label: 'Priorities',
            options: [
                { label: 'High', value: 'High' },
                { label: 'Medium', value: 'Medium' },
                { label: 'Low', value: 'Low' },
                { label: 'Urgent', value: 'Urgent' },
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
                        Pending Tasks
                    </h1>

                    <p className="mt-1 text-xs text-[#858990] sm:text-sm">
                        Monitor tasks waiting to be started by your team.
                    </p>
                </div>

                <div className="flex items-center gap-2 rounded-lg border border-white/[0.07] bg-[#121419] px-3 py-2">
                    <ClipboardList size={15} className="text-[#BEF050]" />
                    <span className="text-xs text-[#A1A5AD]">
                        Task Management
                    </span>
                </div>
            </div>

            <KPIGrid items={kpis} />

            <DataTable<Task>
                title="All Pending Tasks"
                data={tasks}
                columns={columns}
                filters={filters}
                getRowKey={(task) => task.id}
                searchText={(task) => `${task.title} ${task.assignedTo ?? ''}`}
                searchPlaceholder="Search tasks or employees..."
                emptyTitle={loading ? 'Loading pending tasks...' : 'No pending tasks found'}
                emptyDescription={
                    loading
                        ? 'Please wait.'
                        : 'New tasks waiting to be started will appear here.'
                }
            />

            {selectedTask && taskAction && (
                <TaskActionModal
                    task={selectedTask}
                    mode={taskAction}
                    onClose={() => {
                        setSelectedTask(null)
                        setTaskAction(null)
                    }}
                    onUpdated={handleTaskUpdated}
                    onDeleted={handleTaskDeleted}
                />
            )}
        </div>
    )
}

export default PendingTasks