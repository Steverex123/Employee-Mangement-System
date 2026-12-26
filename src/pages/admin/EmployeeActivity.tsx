import { useEffect, useState } from 'react'
import {
    Activity,
    CalendarDays,
    Clock3,
    RefreshCcw,
    Users,
    LogIn,
    LogOut,
    Trash2,
} from 'lucide-react'

import { supabase } from '../../lib/supabaseClient'

type Employee = {
    id: string
    employee_id: string
    full_name: string
}

type ActivityEvent = {
    id: string
    employee_id: string
    session_id: string
    activity_type: 'Login' | 'Logout'
    created_at: string
}

type ActivitySession = {
    session_id: string
    employee_id: string
    login: string
    logout: string | null
}

const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    })
}

const formatTime = (date: string) => {
    return new Date(date).toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
    })
}

const getLocalDate = (date: string) => {
    const d = new Date(date)

    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')

    return `${year}-${month}-${day}`
}

const formatDuration = (login: string, logout: string | null) => {
    if (!logout) return '—'

    const difference =
        new Date(logout).getTime() - new Date(login).getTime()

    if (difference < 0) return '—'

    const minutes = Math.floor(difference / 60000)
    const hours = Math.floor(minutes / 60)
    const remainingMinutes = minutes % 60

    return `${hours}h ${remainingMinutes}m`
}

const EmployeeActivity = () => {
    const [employees, setEmployees] = useState<Employee[]>([])
    const [sessions, setSessions] = useState<ActivitySession[]>([])

    const [selectedEmployee, setSelectedEmployee] = useState('')
    const [selectedDate, setSelectedDate] = useState('')

    const [loading, setLoading] = useState(true)
    const [refreshing, setRefreshing] = useState(false)
    const [clearing, setClearing] = useState(false)
    const [error, setError] = useState('')

    const fetchActivity = async (initial = false) => {
        if (initial) {
            setLoading(true)
        } else {
            setRefreshing(true)
        }

        setError('')

        try {
            const [employeeResult, activityResult] = await Promise.all([
                supabase
                    .from('employees')
                    .select('id, employee_id, full_name')
                    .eq('role', 'Employee')
                    .order('full_name'),

                supabase
                    .from('employee_activity')
                    .select(
                        'id, employee_id, session_id, activity_type, created_at'
                    )
                    .order('created_at', { ascending: true }),
            ])

            if (employeeResult.error) {
                throw employeeResult.error
            }

            if (activityResult.error) {
                throw activityResult.error
            }

            setEmployees((employeeResult.data ?? []) as Employee[])

            const events =
                (activityResult.data ?? []) as ActivityEvent[]

            const sessionMap = new Map<string, ActivitySession>()

            events.forEach((event) => {
                const key = `${event.employee_id}:${event.session_id}`

                if (event.activity_type === 'Login') {
                    if (!sessionMap.has(key)) {
                        sessionMap.set(key, {
                            session_id: event.session_id,
                            employee_id: event.employee_id,
                            login: event.created_at,
                            logout: null,
                        })
                    }
                }

                if (event.activity_type === 'Logout') {
                    const session = sessionMap.get(key)

                    if (session && !session.logout) {
                        session.logout = event.created_at
                    }
                }
            })

            const activitySessions = Array.from(
                sessionMap.values()
            ).sort(
                (a, b) =>
                    new Date(b.login).getTime() -
                    new Date(a.login).getTime()
            )

            setSessions(activitySessions)
        } catch (err) {
            const message =
                err && typeof err === 'object' && 'message' in err
                    ? String(err.message)
                    : 'Unable to load employee activity.'

            setError(message)
        } finally {
            setLoading(false)
            setRefreshing(false)
        }
    }

    useEffect(() => {
        void fetchActivity(true)
    }, [])

    const clearActivity = async () => {
        const confirmed = window.confirm(
            'Clear all employee activity history? This cannot be undone.'
        )

        if (!confirmed) return

        setClearing(true)
        setError('')

        const { data, error: invokeError } =
            await supabase.functions.invoke('clear-employee-activity')

        if (invokeError || !data?.success) {
            let message = data?.error || 'Unable to clear employee activity.'

            if (invokeError) {
                try {
                    const response = await invokeError.context.json()
                    message = response?.error || invokeError.message
                } catch {
                    message = invokeError.message
                }
            }

            setError(message)
            setClearing(false)
            return
        }

        setSessions([])
        setClearing(false)
    }

    const employeeMap = new Map(
        employees.map((employee) => [employee.id, employee])
    )

    const filteredSessions = sessions.filter((session) => {
        const isEmployee = employeeMap.has(session.employee_id)

        const matchesEmployee =
            !selectedEmployee ||
            session.employee_id === selectedEmployee

        const matchesDate =
            !selectedDate ||
            getLocalDate(session.login) === selectedDate

        return isEmployee && matchesEmployee && matchesDate
    })

    return (
        <div className="space-y-6 text-[#F0F2F4]">

            {/* Page Header */}
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">
                        Employee Activity
                    </h1>

                    <p className="mt-1 text-sm text-[#9297A0]">
                        View employee login, logout and session history.
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={clearActivity}
                        disabled={clearing || loading || sessions.length === 0}
                        className="flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/[0.06] px-4 py-2.5 text-sm text-red-400 hover:bg-red-500/10 disabled:opacity-50"
                    >
                        <Trash2 size={15} />
                        {clearing ? 'Clearing...' : 'Clear activity'}
                    </button>

                    <button
                        type="button"
                        onClick={() => void fetchActivity()}
                        disabled={refreshing || loading || clearing}
                        className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#121419] px-4 py-2.5 text-sm text-[#D4D7DC] hover:bg-white/5 disabled:opacity-50"
                    >
                        <RefreshCcw
                            size={15}
                            className={refreshing ? 'animate-spin' : ''}
                        />
                        Refresh
                    </button>
                </div>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-3">

                <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#121419] px-3 py-2.5">
                    <Users size={16} className="text-[#BEF050]" />

                    <select
                        value={selectedEmployee}
                        onChange={(e) =>
                            setSelectedEmployee(e.target.value)
                        }
                        className="bg-transparent text-sm outline-none"
                    >
                        <option value="" className="bg-[#121419]">
                            All Employees
                        </option>

                        {employees.map((employee) => (
                            <option
                                key={employee.id}
                                value={employee.id}
                                className="bg-[#121419]"
                            >
                                {employee.full_name}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#121419] px-3 py-2.5">
                    <CalendarDays
                        size={16}
                        className="text-[#BEF050]"
                    />

                    <input
                        type="date"
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        className="bg-transparent text-sm outline-none [color-scheme:dark]"
                    />
                </div>
                <button
                    type="button"
                    onClick={() => {
                        setSelectedEmployee('')
                        setSelectedDate('')
                    }}
                    className="text-sm text-[#9297A0] hover:text-[#BEF050] rounded-lg border border-white/10 bg-[#121419] px-3 py-2.5"
                >
                    Clear filters
                </button>
            </div>

            {/* Activity Table */}
            <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#121419]">

                <div className="flex items-center gap-3 border-b border-white/[0.08] px-5 py-4">
                    <Activity size={19} className="text-[#BEF050]" />

                    <h2 className="font-semibold">
                        Session History
                    </h2>
                </div>

                {loading ? (
                    <div className="p-10 text-center text-sm text-[#9297A0]">
                        Loading activity...
                    </div>
                ) : error ? (
                    <div className="p-10 text-center text-sm text-red-400">
                        {error}
                    </div>
                ) : filteredSessions.length === 0 ? (
                    <div className="flex flex-col items-center gap-3 p-12 text-[#9297A0]">
                        <Activity size={28} />
                        <p className="text-sm">
                            No employee activity found.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-white/[0.025] text-xs text-[#9297A0]">
                                <tr>
                                    <th className="px-5 py-4">Employee</th>
                                    <th className="px-5 py-4">Date</th>
                                    <th className="px-5 py-4">Login</th>
                                    <th className="px-5 py-4">Logout</th>
                                    <th className="px-5 py-4">Duration</th>
                                    <th className="px-5 py-4">Status</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredSessions.map((session) => {
                                    const employee = employeeMap.get(
                                        session.employee_id
                                    )

                                    return (
                                        <tr
                                            key={`${session.employee_id}:${session.session_id}`}
                                            className="border-t border-white/[0.06] transition-colors hover:bg-white/[0.025]"
                                        >
                                            <td className="whitespace-nowrap px-5 py-4">
                                                <p className="font-medium">
                                                    {employee?.full_name ?? 'Unknown Employee'}
                                                </p>

                                                <p className="mt-1 text-xs text-[#777C85]">
                                                    {employee?.employee_id ?? '—'}
                                                </p>
                                            </td>

                                            <td className="whitespace-nowrap px-5 py-4 text-[#B5BAC2]">
                                                {formatDate(session.login)}
                                            </td>

                                            <td className="whitespace-nowrap px-5 py-4">
                                                <div className="flex items-center gap-2">
                                                    <LogIn
                                                        size={15}
                                                        className="text-[#BEF050]"
                                                    />
                                                    {formatTime(session.login)}
                                                </div>
                                            </td>

                                            <td className="whitespace-nowrap px-5 py-4">
                                                {session.logout ? (
                                                    <div className="flex items-center gap-2">
                                                        <LogOut
                                                            size={15}
                                                            className="text-[#9297A0]"
                                                        />
                                                        {formatTime(session.logout)}
                                                    </div>
                                                ) : (
                                                    <span className="text-[#777C85]">
                                                        —
                                                    </span>
                                                )}
                                            </td>

                                            <td className="whitespace-nowrap px-5 py-4">
                                                <div className="flex items-center gap-2 text-[#B5BAC2]">
                                                    <Clock3 size={15} />
                                                    {formatDuration(
                                                        session.login,
                                                        session.logout
                                                    )}
                                                </div>
                                            </td>

                                            <td className="px-5 py-4">
                                                <span
                                                    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${session.logout
                                                        ? 'bg-[#BEF050]/10 text-[#BEF050]'
                                                        : 'bg-amber-400/10 text-amber-400'
                                                        }`}
                                                >
                                                    <span className="h-1.5 w-1.5 rounded-full bg-current" />

                                                    {session.logout
                                                        ? 'Completed'
                                                        : 'Open session'}
                                                </span>
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    )
}

export default EmployeeActivity