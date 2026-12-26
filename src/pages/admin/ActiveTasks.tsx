import { useEffect, useState } from 'react'

import { supabase } from '../../lib/supabaseClient'

import KPIGrid, { type KPIItem } from '../../components/common/KPIGrid'
import DataTable, {
    type TableColumn,
    type TableFilter,
} from '../../components/common/DataTable'
import TableActionButton from '../../components/common/TableActionButton'
import TaskActionModal, {
    type TaskActionMode,
    type TaskActionUpdate,
} from '../../components/common/TaskActionModal'

import {
    ClipboardList,
    Clock,
    CircleAlert,
    UserRoundPlus,
    Eye,
    Pencil,
    UserRoundCog,
    Flag,
    Trash2,
} from 'lucide-react'

type TaskStatus = 'Pending' | 'In Progress'
type TaskPriority = 'Urgent' | 'High' | 'Medium' | 'Low'

type Task = {
    id: string
    title: string
    assignedTo: string | null
    priority: TaskPriority
    deadline: string | null
    status: TaskStatus
}

const priorityStyles: Record<TaskPriority, string> = {
    Urgent: 'bg-red-500/20 text-red-400 border-red-500/30',
    High: 'bg-red-500/10 text-red-400 border-red-500/20',
    Medium: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
    Low: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
}

const statusStyles: Record<TaskStatus, string> = {
    Pending: 'bg-yellow-500/10 text-yellow-400',
    'In Progress': 'bg-[#BEF050]/10 text-[#BEF050]',
}

const formatDate = (date: string | null) => {
    if (!date) return 'No deadline'

    return new Date(date).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    })
}

const ActiveTasks = () => {
    const [tasks, setTasks] = useState<Task[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [selectedTask, setSelectedTask] = useState<Task | null>(null)
    const [taskAction, setTaskAction] = useState<TaskActionMode | null>(null)


    useEffect(() => {
        const fetchTasks = async () => {
            setLoading(true)
            setError('')

            const { data, error } = await supabase
                .from('tasks')
                .select(`
                id,
                title,
                employee_id,
                priority,
                deadline,
                status
            `)
                .in('status', ['Pending', 'In Progress'])
                .order('deadline', { ascending: true })

            if (error) {
                setError(error.message)
                setLoading(false)
                return
            }

            const { data: employees, error: employeeError } =
                await supabase.from('employees').select('*')

            if (employeeError) {
                setError(employeeError.message)
                setLoading(false)
                return
            }

            const formattedTasks: Task[] = (data ?? []).map((task) => {
                const employee = employees?.find(
                    (emp) => emp.id === task.employee_id
                )

                return {
                    id: task.id,
                    title: task.title,
                    assignedTo: employee?.full_name ?? employee?.name ?? null,
                    priority: task.priority as TaskPriority,
                    deadline: task.deadline,
                    status: task.status as TaskStatus,
                }
            })

            setTasks(formattedTasks)
            setLoading(false)
        }

        fetchTasks()

        window.addEventListener('tasks-updated', fetchTasks)

        return () => {
            window.removeEventListener('tasks-updated', fetchTasks)
        }
    }, [])


    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const limit = new Date(today)
    limit.setDate(limit.getDate() + 3)

    const dueSoon = tasks.filter((task) => {
        if (!task.deadline) return false

        const deadline = new Date(task.deadline)
        deadline.setHours(0, 0, 0, 0)

        return deadline >= today && deadline <= limit
    }).length

    const unassigned = tasks.filter(
        (task) => !task.assignedTo
    ).length

    const inProgress = tasks.filter(
        (task) => task.status === 'In Progress'
    ).length

    const kpis: KPIItem[] = [
        {
            title: 'Total Active',
            value: tasks.length,
            description: 'Pending and ongoing',
            icon: ClipboardList,
            color: '#BEF050',
        },
        {
            title: 'In Progress',
            value: inProgress,
            description: 'Currently working',
            icon: Clock,
            color: '#6C91D9',
        },
        {
            title: 'Due Soon',
            value: dueSoon,
            description: 'Within 3 days',
            icon: CircleAlert,
            color: '#D6A64C',
        },
        {
            title: 'Unassigned',
            value: unassigned,
            description: 'Awaiting assignment',
            icon: UserRoundPlus,
            color: '#E46D6D',
        },
    ]


    const handleTaskUpdated = (update: TaskActionUpdate) => {
        setTasks((current) =>
            current
                .map((task) =>
                    task.id === update.id ? { ...task, ...update } : task
                )
                .filter((task) =>
                    ['Pending', 'In Progress'].includes(task.status)
                )
        )

        window.dispatchEvent(new Event('tasks-updated'))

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
            key: 'deadline',
            label: 'Deadline',
            sortValue: (task) =>
                task.deadline ? new Date(task.deadline).getTime() : 0,
            render: (task) => formatDate(task.deadline),
        },
        {
            key: 'status',
            label: 'Status',
            render: (task) => (
                <span className={`rounded-md px-2 py-1 text-[10px] ${statusStyles[task.status]}`}>
                    {task.status}
                </span>
            ),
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
                        label="Reassign Employee"
                        icon={UserRoundCog}
                        onClick={() => {
                            setSelectedTask(task)
                            setTaskAction('reassign')
                        }}
                    />
                    <TableActionButton
                        label="Change Priority"
                        icon={Flag}
                        onClick={() => {
                            setSelectedTask(task)
                            setTaskAction('priority')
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
                { label: 'Urgent', value: 'Urgent' },
                { label: 'High', value: 'High' },
                { label: 'Medium', value: 'Medium' },
                { label: 'Low', value: 'Low' },
            ],
            matches: (task, value) => task.priority === value,
        },
        {
            label: 'Statuses',
            options: [
                { label: 'Pending', value: 'Pending' },
                { label: 'In Progress', value: 'In Progress' },
            ],
            matches: (task, value) => task.status === value,
        },
    ]

    return (
        <div className="w-full space-y-5 sm:space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-xl font-semibold tracking-tight text-[#F0F2F4] sm:text-2xl">
                        Active Tasks
                    </h1>

                    <p className="mt-1 text-xs text-[#858990] sm:text-sm">
                        Manage and monitor tasks assigned across your team.
                    </p>
                </div>

                <div className="flex items-center gap-2 rounded-lg border border-white/[0.07] bg-[#121419] px-3 py-2">
                    <ClipboardList size={15} className="text-[#BEF050]" />

                    <span className="text-xs text-[#A1A5AD]">
                        Task Management
                    </span>
                </div>
            </div>

            {loading ? (
                <p className="text-sm text-[#858990]">
                    Loading active tasks...
                </p>
            ) : error ? (
                <p className="text-sm text-red-400">{error}</p>
            ) : (
                <>
                    <KPIGrid items={kpis} />

                    <DataTable<Task>
                        title="All Active Tasks"
                        data={tasks}
                        columns={columns}
                        filters={filters}
                        getRowKey={(task) => task.id}
                        searchText={(task) =>
                            `${task.title} ${task.assignedTo ?? ''}`
                        }
                        searchPlaceholder="Search tasks or employees..."
                        emptyTitle="No active tasks found"
                        emptyDescription="Tasks assigned to employees will appear here."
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
                </>
            )}
        </div>
    )
}

export default ActiveTasks