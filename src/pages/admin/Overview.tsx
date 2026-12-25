
import { useMemo } from 'react'
import KPIGrid, { type KPIItem } from '../../components/common/KPIGrid'
import {
    Users,
    ClipboardList,
    ClipboardCheck,
    ClockAlert,
    CalendarDays,
    FileText,
    Activity,
    Clock,
    Inbox,
} from 'lucide-react'

type TaskStatus = 'Completed' | 'In Progress' | 'Pending' | 'Overdue'

type TaskOverview = {
    status: TaskStatus
    count: number
}

type EmployeeActivity = {
    id: string
    name: string
    task: string
    status: 'Working' | 'Idle' | 'Offline'
}

type WorkSubmission = {
    id: string
    employee: string
    title: string
    submittedAt: string
    status: 'Pending Review' | 'Approved' | 'Revision Required'
}

type UpcomingDeadline = {
    id: string
    title: string
    employee: string
    deadline: string
}

const taskColors: Record<TaskStatus, string> = {
    Completed: '#BEF050',
    'In Progress': '#6C91D9',
    Pending: '#D6A64C',
    Overdue: '#E46D6D',
}

const statusColors = {
    Working: '#BEF050',
    Idle: '#D6A64C',
    Offline: '#858990',
}

const AdminOverview = () => {
    // Empty data for now. Connect these to Supabase later.
    const employees: EmployeeActivity[] = []
    const submissions: WorkSubmission[] = []
    const deadlines: UpcomingDeadline[] = []

    const taskOverview: TaskOverview[] = [
        { status: 'Completed', count: 0 },
        { status: 'In Progress', count: 0 },
        { status: 'Pending', count: 0 },
        { status: 'Overdue', count: 0 },
    ]

    const totalTasks = taskOverview.reduce(
        (total, item) => total + item.count,
        0
    )

    const activeTasks =
        taskOverview.find((item) => item.status === 'In Progress')?.count ?? 0

    const pendingReviews = submissions.filter(
        (item) => item.status === 'Pending Review'
    ).length

    const overdueTasks =
        taskOverview.find((item) => item.status === 'Overdue')?.count ?? 0

    const pieBackground = useMemo(() => {
        if (totalTasks === 0) {
            return '#25282E'
        }

        let currentPercentage = 0

        const segments = taskOverview.map((item) => {
            const percentage = (item.count / totalTasks) * 100
            const start = currentPercentage
            currentPercentage += percentage

            return `${taskColors[item.status]} ${start}% ${currentPercentage}%`
        })

        return `conic-gradient(${segments.join(', ')})`
    }, [taskOverview, totalTasks])

    const kpis: KPIItem[] = [
        {
            title: 'Total Employees',
            value: employees.length,
            description: 'Registered employees',
            icon: Users,
            color: '#BEF050',
        },
        {
            title: 'Active Tasks',
            value: activeTasks,
            description: 'Currently in progress',
            icon: ClipboardList,
            color: '#6C91D9',
        },
        {
            title: 'Pending Reviews',
            value: pendingReviews,
            description: 'Awaiting approval',
            icon: ClipboardCheck,
            color: '#D6A64C',
        },
        {
            title: 'Overdue Tasks',
            value: overdueTasks,
            description: 'Past their deadlines',
            icon: ClockAlert,
            color: '#E46D6D',
        },
    ]

    return (
        <div className="w-full space-y-5 sm:space-y-6">

            {/* Page Heading */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-xl font-semibold tracking-tight text-[#F0F2F4] sm:text-2xl">
                        Dashboard Overview
                    </h1>
                    <p className="mt-1 text-xs text-[#858990] sm:text-sm">
                        Monitor your team's performance and daily operations.
                    </p>
                </div>

                <div className="flex items-center gap-2 rounded-lg border border-white/[0.07] bg-[#121419] px-3 py-2">
                    <CalendarDays size={15} className="text-[#BEF050]" />
                    <span className="text-xs text-[#A1A5AD]">
                        Overview
                    </span>
                </div>
            </div>

            {/* KPI Cards */}

            <KPIGrid items={kpis} />

            {/* Main Dashboard Grid */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">

                {/* Task Overview */}
                <section className="rounded-xl border border-white/[0.07] bg-[#121419] p-4 sm:p-5 lg:col-span-2">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-sm font-semibold text-[#F0F2F4]">
                                Task Overview
                            </h3>
                            <p className="mt-1 text-xs text-[#777D86]">
                                Distribution by task status
                            </p>
                        </div>

                        <ClipboardList
                            size={18}
                            className="text-[#858990]"
                        />
                    </div>

                    <div className="mt-5 flex flex-col items-center gap-5 sm:flex-row sm:justify-around">
                        {/* Pie Chart */}
                        <div
                            className="relative h-40 w-40 shrink-0 rounded-full"
                            style={{ background: pieBackground }}
                            role="img"
                            aria-label="Task status pie chart"
                        >
                            {totalTasks === 0 && (
                                <div className="absolute inset-0 flex items-center justify-center">
                                    <span className="text-xs text-[#858990]">
                                        No task data
                                    </span>
                                </div>
                            )}
                        </div>

                        {/* Chart Labels */}
                        <div className="w-full space-y-3 sm:w-auto sm:min-w-[135px]">
                            {taskOverview.map((item) => (
                                <div
                                    key={item.status}
                                    className="flex items-center justify-between gap-4"
                                >
                                    <div className="flex items-center gap-2">
                                        <span
                                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                                            style={{
                                                backgroundColor:
                                                    taskColors[item.status],
                                            }}
                                        />

                                        <span className="text-xs text-[#A1A5AD]">
                                            {item.status}
                                        </span>
                                    </div>

                                    <span className="text-xs font-medium tabular-nums text-[#F0F2F4]">
                                        {item.count}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="mt-5 border-t border-white/[0.06] pt-4">
                        <div className="flex items-center justify-between">
                            <span className="text-xs text-[#858990]">
                                Total Tasks
                            </span>
                            <span className="text-sm font-semibold text-[#F0F2F4]">
                                {totalTasks}
                            </span>
                        </div>
                    </div>
                </section>

                {/* Employee Activity */}
                <section className="rounded-xl border border-white/[0.07] bg-[#121419] p-4 sm:p-5 lg:col-span-3">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-sm font-semibold text-[#F0F2F4]">
                                Employee Activity
                            </h3>
                            <p className="mt-1 text-xs text-[#777D86]">
                                Current team activity
                            </p>
                        </div>

                        <Activity size={18} className="text-[#858990]" />
                    </div>

                    <div className="mt-4">
                        {employees.length === 0 ? (
                            <EmptyState message="No employee activity available yet." />
                        ) : (
                            <div className="space-y-3">
                                {employees.map((employee) => (
                                    <div
                                        key={employee.id}
                                        className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.05] pb-3 last:border-0"
                                    >
                                        <div className="flex min-w-0 items-center gap-3">
                                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/[0.05] text-xs font-semibold text-[#BEF050]">
                                                {employee.name
                                                    .charAt(0)
                                                    .toUpperCase()}
                                            </div>

                                            <div className="min-w-0">
                                                <p className="truncate text-xs font-medium text-[#E5E7EB]">
                                                    {employee.name}
                                                </p>
                                                <p className="mt-1 truncate text-[11px] text-[#777D86]">
                                                    {employee.task || 'No assigned task'}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex shrink-0 items-center gap-2">
                                            <span
                                                className="h-2 w-2 rounded-full"
                                                style={{
                                                    backgroundColor:
                                                        statusColors[employee.status],
                                                }}
                                            />
                                            <span className="text-[11px] text-[#A1A5AD]">
                                                {employee.status}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </section>
            </div>

            {/* Bottom Dashboard Grid */}
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">

                {/* Recent Submissions */}
                <section className="min-w-0 rounded-xl border border-white/[0.07] bg-[#121419] p-4 sm:p-5">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-sm font-semibold text-[#F0F2F4]">
                                Recent Submissions
                            </h3>
                            <p className="mt-1 text-xs text-[#777D86]">
                                Latest employee work submissions
                            </p>
                        </div>

                        <FileText size={18} className="text-[#858990]" />
                    </div>

                    <div className="mt-4">
                        {submissions.length === 0 ? (
                            <EmptyState message="No work submissions yet." />
                        ) : (
                            <div className="space-y-3">
                                {submissions.map((submission) => (
                                    <div
                                        key={submission.id}
                                        className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.05] pb-3 last:border-0"
                                    >
                                        <div className="min-w-0">
                                            <p className="truncate text-xs font-medium text-[#E5E7EB]">
                                                {submission.title}
                                            </p>
                                            <p className="mt-1 text-[11px] text-[#777D86]">
                                                {submission.employee} · {submission.submittedAt}
                                            </p>
                                        </div>

                                        <span className="shrink-0 rounded-md bg-white/[0.05] px-2 py-1 text-[10px] text-[#A1A5AD]">
                                            {submission.status}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </section>

                {/* Upcoming Deadlines */}
                <section className="min-w-0 rounded-xl border border-white/[0.07] bg-[#121419] p-4 sm:p-5">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-sm font-semibold text-[#F0F2F4]">
                                Upcoming Deadlines
                            </h3>
                            <p className="mt-1 text-xs text-[#777D86]">
                                Tasks approaching their deadlines
                            </p>
                        </div>

                        <Clock size={18} className="text-[#858990]" />
                    </div>

                    <div className="mt-4">
                        {deadlines.length === 0 ? (
                            <EmptyState message="No upcoming deadlines." />
                        ) : (
                            <div className="space-y-3">
                                {deadlines.map((deadline) => (
                                    <div
                                        key={deadline.id}
                                        className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.05] pb-3 last:border-0"
                                    >
                                        <div className="min-w-0">
                                            <p className="truncate text-xs font-medium text-[#E5E7EB]">
                                                {deadline.title}
                                            </p>
                                            <p className="mt-1 text-[11px] text-[#777D86]">
                                                {deadline.employee}
                                            </p>
                                        </div>

                                        <span className="shrink-0 rounded-md bg-white/[0.05] px-2 py-1 text-[10px] text-[#A1A5AD]">
                                            {deadline.deadline}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </section>
            </div>
        </div>
    )
}

type EmptyStateProps = {
    message: string
}

const EmptyState = ({ message }: EmptyStateProps) => {
    return (
        <div className="flex min-h-[110px] flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-white/[0.07] px-4 py-5 text-center">
            <Inbox size={19} className="text-[#626873]" />
            <p className="text-xs text-[#777D86]">
                {message}
            </p>
        </div>
    )
}

export default AdminOverview
