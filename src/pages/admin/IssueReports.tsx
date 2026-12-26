
import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import {
    AlertCircle,
    CheckCircle2,
    Clock,
    Search,
    X,
    ChevronDown,
    MessageSquare,
    User,
    CalendarDays,
    Trash2,
    Eye,
} from 'lucide-react'
import TableActionButton from '../../components/common/TableActionButton'

type ReportStatus = 'Pending' | 'In Progress' | 'Resolved' | 'Rejected'
type Priority = 'Low' | 'Medium' | 'High' | 'Urgent'

type IssueReport = {
    id: string
    employee_id: string
    employeeName: string
    employeeId: string
    category: string
    priority: Priority
    summary: string
    details: string
    status: ReportStatus
    createdAt: string
}

const statusStyles: Record<ReportStatus, string> = {
    Pending: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
    'In Progress': 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    Resolved: 'bg-[#BEF050]/10 text-[#BEF050] border-[#BEF050]/20',
    Rejected: 'bg-red-500/10 text-red-400 border-red-500/20',
}

const priorityStyles: Record<Priority, string> = {
    Low: 'text-gray-400',
    Medium: 'text-blue-400',
    High: 'text-orange-400',
    Urgent: 'text-red-400',
}

export default function IssueReports() {
    const [reports, setReports] = useState<IssueReport[]>([])
    const [search, setSearch] = useState('')
    const [statusFilter, setStatusFilter] = useState('All')
    const [selectedReport, setSelectedReport] = useState<IssueReport | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [updating, setUpdating] = useState(false)
    const [deletingReportId, setDeletingReportId] = useState<string | null>(null)
    const [reportToDelete, setReportToDelete] = useState<IssueReport | null>(null)

    useEffect(() => {
        async function fetchReports() {
            setLoading(true)
            setError('')

            const { data, error } = await supabase
                .from('ai_issue_reports')
                .select(`
                    id,
                    employee_id,
                    category,
                    priority,
                    summary,
                    details,
                    status,
                    created_at,
                    employee:employees!ai_issue_reports_employee_id_fkey (
                        employee_id,
                        full_name
                    )
                `)
                .order('created_at', { ascending: false })

            if (error) {
                setError(error.message)
                setLoading(false)
                return
            }

            const formattedReports: IssueReport[] = (data ?? []).map((item: any) => ({
                id: item.id,
                employee_id: item.employee_id,
                employeeName: item.employee?.full_name ?? 'Unknown Employee',
                employeeId: item.employee?.employee_id ?? 'N/A',
                category: item.category,
                priority: item.priority,
                summary: item.summary,
                details: item.details,
                status: item.status,
                createdAt: item.created_at,
            }))

            setReports(formattedReports)
            setLoading(false)
        }

        fetchReports()
    }, [])

    const filteredReports = useMemo(() => {
        return reports.filter((report) => {
            const searchTerm = search.toLowerCase()

            const matchesSearch =
                report.employeeName.toLowerCase().includes(searchTerm) ||
                report.employeeId.toLowerCase().includes(searchTerm) ||
                report.id.toLowerCase().includes(searchTerm) ||
                report.summary.toLowerCase().includes(searchTerm)

            const matchesStatus =
                statusFilter === 'All' || report.status === statusFilter

            return matchesSearch && matchesStatus
        })
    }, [reports, search, statusFilter])

    async function updateStatus(id: string, status: ReportStatus) {
        setUpdating(true)
        setError('')

        const { error } = await supabase
            .from('ai_issue_reports')
            .update({
                status,
                updated_at: new Date().toISOString(),
            })
            .eq('id', id)

        if (error) {
            setError(error.message)
            setUpdating(false)
            return
        }

        setReports((current) =>
            current.map((report) =>
                report.id === id ? { ...report, status } : report
            )
        )

        setSelectedReport((current) =>
            current?.id === id ? { ...current, status } : current
        )

        setUpdating(false)
    }

    async function deleteReport(report: IssueReport) {
        setDeletingReportId(report.id)
        setError('')

        const { data, error: invokeError } =
            await supabase.functions.invoke('delete-report', {
                body: { reportId: report.id },
            })

        if (invokeError || !data?.success) {
            let message = data?.error || 'Unable to delete report.'

            if (invokeError) {
                try {
                    const response = await invokeError.context.json()
                    message = response?.error || invokeError.message
                } catch {
                    message = invokeError.message
                }
            }

            setError(message)
            setDeletingReportId(null)
            return
        }

        setReports((current) =>
            current.filter((item) => item.id !== report.id)
        )

        setSelectedReport((current) =>
            current?.id === report.id ? null : current
        )

        setReportToDelete(null)
        setDeletingReportId(null)
    }

    const pendingCount = reports.filter((r) => r.status === 'Pending').length
    const inProgressCount = reports.filter((r) => r.status === 'In Progress').length
    const resolvedCount = reports.filter((r) => r.status === 'Resolved').length

    return (
        <div className="space-y-6 pb-8">
            <div>
                <h1 className="text-2xl font-semibold text-[#F0F2F4]">
                    AI Issue Reports
                </h1>
                <p className="mt-1 text-sm text-gray-500">
                    Review and manage issues reported by employees through the AI assistant.
                </p>
            </div>

            {error && (
                <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
                    {error}
                </div>
            )}

            {loading && (
                <div className="py-12 text-center text-sm text-gray-400">
                    Loading issue reports...
                </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-white/[0.06] bg-[#121419] p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-gray-400">Pending Reports</p>
                        <Clock size={19} className="text-yellow-400" />
                    </div>
                    <p className="mt-3 text-2xl font-semibold text-white">
                        {pendingCount}
                    </p>
                </div>

                <div className="rounded-xl border border-white/[0.06] bg-[#121419] p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-gray-400">In Progress</p>
                        <AlertCircle size={19} className="text-blue-400" />
                    </div>
                    <p className="mt-3 text-2xl font-semibold text-white">
                        {inProgressCount}
                    </p>
                </div>

                <div className="rounded-xl border border-white/[0.06] bg-[#121419] p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-gray-400">Resolved Reports</p>
                        <CheckCircle2 size={19} className="text-[#BEF050]" />
                    </div>
                    <p className="mt-3 text-2xl font-semibold text-white">
                        {resolvedCount}
                    </p>
                </div>
            </div>

            <div className="rounded-xl border border-white/[0.06] bg-[#121419]">
                <div className="flex flex-col gap-4 border-b border-white/[0.06] p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="font-medium text-white">Reported Issues</h2>
                        <p className="mt-1 text-xs text-gray-500">
                            {filteredReports.length} reports found
                        </p>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row">
                        <div className="relative">
                            <Search
                                size={16}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                            />
                            <input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search reports..."
                                className="h-10 w-full rounded-lg border border-white/[0.08] bg-[#0C0D10] pl-9 pr-3 text-sm text-white outline-none placeholder:text-gray-600 focus:border-[#BEF050]/50 sm:w-56"
                            />
                        </div>

                        <div className="relative">
                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className="h-10 w-full appearance-none rounded-lg border border-white/[0.08] bg-[#0C0D10] px-3 pr-9 text-sm text-gray-300 outline-none focus:border-[#BEF050]/50 sm:w-40"
                            >
                                <option value="All">All Statuses</option>
                                <option value="Pending">Pending</option>
                                <option value="In Progress">In Progress</option>
                                <option value="Resolved">Resolved</option>
                                <option value="Rejected">Rejected</option>
                            </select>
                            <ChevronDown
                                size={15}
                                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-500"
                            />
                        </div>
                    </div>
                </div>

                {!loading && (
                    <>
                        {/* Mobile layout */}
                        <div className="space-y-3 p-4 sm:hidden">
                            {filteredReports.map((report) => (
                                <div
                                    key={report.id}
                                    className="rounded-xl border border-white/[0.07] bg-[#0C0D10]/60 p-4 transition-colors hover:bg-white/[0.035]"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-medium text-white">
                                                {report.id}
                                            </p>
                                            <p className="mt-1 line-clamp-2 text-xs text-gray-500">
                                                {report.summary}
                                            </p>
                                        </div>

                                        <div className="flex shrink-0 items-center gap-1">
                                            <TableActionButton
                                                label="View Details"
                                                icon={Eye}
                                                onClick={() => setSelectedReport(report)}
                                            />
                                            <TableActionButton
                                                label="Delete Report"
                                                icon={Trash2}
                                                danger
                                                disabled={deletingReportId === report.id}
                                                onClick={() => setReportToDelete(report)}
                                            />
                                        </div>
                                    </div>

                                    <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                                        <div>
                                            <p className="text-gray-500">Employee</p>
                                            <p className="mt-1 truncate text-gray-200">
                                                {report.employeeName}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-gray-500">Category</p>
                                            <p className="mt-1 text-gray-300">
                                                {report.category}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-gray-500">Priority</p>
                                            <p className={`mt-1 font-medium ${priorityStyles[report.priority]}`}>
                                                {report.priority}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-gray-500">Date</p>
                                            <p className="mt-1 text-gray-300">
                                                {new Date(report.createdAt).toLocaleDateString()}
                                            </p>
                                        </div>
                                    </div>

                                    <span className={`mt-4 inline-block rounded-md border px-2.5 py-1 text-xs ${statusStyles[report.status]}`}>
                                        {report.status}
                                    </span>
                                </div>
                            ))}

                            {filteredReports.length === 0 && (
                                <div className="py-10 text-center">
                                    <MessageSquare
                                        size={25}
                                        className="mx-auto mb-3 text-gray-600"
                                    />
                                    <p className="text-sm text-gray-400">
                                        No issue reports found.
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Desktop layout */}
                        <div className="hidden w-full overflow-x-auto sm:block">
                            <table className="w-full min-w-[900px] table-fixed border-collapse text-left">
                                <colgroup>
                                    <col className="w-[25%]" />
                                    <col className="w-[18%]" />
                                    <col className="w-[14%]" />
                                    <col className="w-[10%]" />
                                    <col className="w-[12%]" />
                                    <col className="w-[13%]" />
                                    <col className="w-[16%]" />
                                </colgroup>

                                <thead>
                                    <tr className="border-b border-white/[0.06] text-xs text-gray-500">
                                        <th className="px-5 py-4 font-medium">Report</th>
                                        <th className="px-5 py-4 font-medium">Employee</th>
                                        <th className="px-5 py-4 font-medium">Category</th>
                                        <th className="px-5 py-4 font-medium">Priority</th>
                                        <th className="px-5 py-4 font-medium">Date</th>
                                        <th className="px-5 py-4 font-medium">Status</th>
                                        <th className="px-5 py-4 font-medium">Action</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {filteredReports.map((report) => (
                                        <tr
                                            key={report.id}
                                            className="border-b border-white/[0.04] transition hover:bg-white/[0.02]"
                                        >
                                            <td className="px-5 py-4">
                                                <p className="truncate text-sm font-medium text-white">
                                                    {report.id}
                                                </p>
                                                <p className="mt-1 max-w-[230px] truncate text-xs text-gray-500">
                                                    {report.summary}
                                                </p>
                                            </td>

                                            <td className="px-5 py-4">
                                                <p className="truncate text-sm text-gray-200">
                                                    {report.employeeName}
                                                </p>
                                                <p className="mt-1 text-xs text-gray-500">
                                                    {report.employeeId}
                                                </p>
                                            </td>

                                            <td className="whitespace-nowrap px-5 py-4 text-sm text-gray-400">
                                                {report.category}
                                            </td>

                                            <td className="whitespace-nowrap px-5 py-4">
                                                <span className={`text-sm font-medium ${priorityStyles[report.priority]}`}>
                                                    {report.priority}
                                                </span>
                                            </td>

                                            <td className="whitespace-nowrap px-5 py-4 text-sm text-gray-400">
                                                {new Date(report.createdAt).toLocaleDateString()}
                                            </td>

                                            <td className="whitespace-nowrap px-5 py-4">
                                                <span className={`inline-block rounded-md border px-2.5 py-1 text-xs ${statusStyles[report.status]}`}>
                                                    {report.status}
                                                </span>
                                            </td>

                                            <td className="px-5 py-4">
                                                <div className="flex items-center justify-start gap-2">
                                                    <TableActionButton
                                                        label="View Details"
                                                        icon={Eye}
                                                        onClick={() => setSelectedReport(report)}
                                                    />
                                                    <TableActionButton
                                                        label="Delete Report"
                                                        icon={Trash2}
                                                        danger
                                                        disabled={deletingReportId === report.id}
                                                        onClick={() => setReportToDelete(report)}
                                                    />
                                                </div>
                                            </td>
                                        </tr>
                                    ))}

                                    {filteredReports.length === 0 && (
                                        <tr>
                                            <td colSpan={7} className="px-5 py-12 text-center">
                                                <MessageSquare
                                                    size={25}
                                                    className="mx-auto mb-3 text-gray-600"
                                                />
                                                <p className="text-sm text-gray-400">
                                                    No issue reports found.
                                                </p>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}

                {/* Delete confirmation */}
                {reportToDelete && (
                    <div
                        className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
                        role="presentation"
                        onMouseDown={(event) => {
                            if (
                                event.target === event.currentTarget &&
                                !deletingReportId
                            ) {
                                setReportToDelete(null)
                            }
                        }}
                    >
                        <div
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="delete-report-title"
                            className="w-full max-w-md rounded-2xl border border-white/[0.08] bg-[#121419] p-6 shadow-2xl"
                        >
                            <div className="flex items-center gap-3">
                                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-500/10 text-red-400">
                                    <Trash2 size={20} />
                                </div>
                                <div>
                                    <h2
                                        id="delete-report-title"
                                        className="font-semibold text-white"
                                    >
                                        Delete Report
                                    </h2>
                                    <p className="mt-1 text-xs text-gray-500">
                                        This action cannot be undone.
                                    </p>
                                </div>
                            </div>

                            <p className="mt-5 text-sm leading-6 text-gray-300">
                                Delete report{' '}
                                <span className="font-semibold text-white">
                                    {reportToDelete.id}
                                </span>
                                ?
                            </p>

                            <div className="mt-6 flex justify-end gap-3">
                                <button
                                    type="button"
                                    disabled={deletingReportId !== null}
                                    onClick={() => setReportToDelete(null)}
                                    className="rounded-lg border border-white/10 px-4 py-2.5 text-sm text-gray-300 hover:bg-white/[0.05] disabled:opacity-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    disabled={deletingReportId !== null}
                                    onClick={() => deleteReport(reportToDelete)}
                                    className="rounded-lg bg-red-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-600 disabled:opacity-50"
                                >
                                    {deletingReportId === reportToDelete.id
                                        ? 'Deleting...'
                                        : 'Delete Report'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Report details modal */}
            {selectedReport && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-2 sm:p-4">
                    <div className="flex max-h-[calc(100dvh-1rem)] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-[#121419] shadow-2xl sm:max-h-[calc(100dvh-2rem)]">
                        <div className="flex shrink-0 items-center justify-between border-b border-white/[0.06] p-4 sm:p-5">
                            <div>
                                <p className="text-xs text-gray-500">
                                    {selectedReport.id}
                                </p>
                                <h2 className="mt-1 text-lg font-semibold text-white">
                                    Issue Details
                                </h2>
                            </div>
                            <button
                                onClick={() => setSelectedReport(null)}
                                className="rounded-lg p-2 text-gray-400 hover:bg-white/[0.06] hover:text-white"
                            >
                                <X size={19} />
                            </button>
                        </div>

                        <div className="space-y-4 overflow-y-auto p-4 sm:space-y-5 sm:p-5">
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/[0.06] text-gray-300">
                                    <User size={18} />
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-white">
                                        {selectedReport.employeeName}
                                    </p>
                                    <p className="text-xs text-gray-500">
                                        {selectedReport.employeeId}
                                    </p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <p className="text-xs text-gray-500">Category</p>
                                    <p className="mt-1 text-sm text-gray-200">
                                        {selectedReport.category}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500">Priority</p>
                                    <p className={`mt-1 text-sm font-medium ${priorityStyles[selectedReport.priority]}`}>
                                        {selectedReport.priority}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500">Date reported</p>
                                    <p className="mt-1 flex items-center gap-2 text-sm text-gray-200">
                                        <CalendarDays size={14} />
                                        {new Date(selectedReport.createdAt).toLocaleString()}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500">Current status</p>
                                    <span className={`mt-1 inline-block rounded-md border px-2 py-1 text-xs ${statusStyles[selectedReport.status]}`}>
                                        {selectedReport.status}
                                    </span>
                                </div>
                            </div>

                            <div>
                                <p className="text-xs text-gray-500">Issue summary</p>
                                <p className="mt-2 text-sm text-white">
                                    {selectedReport.summary}
                                </p>
                            </div>

                            <div className="rounded-lg border border-white/[0.06] bg-[#0C0D10] p-4">
                                <p className="mb-2 text-xs font-medium text-gray-400">
                                    Report details
                                </p>
                                <p className="text-sm leading-6 text-gray-300">
                                    {selectedReport.details}
                                </p>
                            </div>

                            <div>
                                <label className="mb-2 block text-xs font-medium text-gray-400">
                                    Update report status
                                </label>

                                {error && (
                                    <p className="mb-2 text-xs text-red-400">
                                        {error}
                                    </p>
                                )}

                                <select
                                    value={selectedReport.status}
                                    disabled={updating}
                                    onChange={(e) =>
                                        updateStatus(
                                            selectedReport.id,
                                            e.target.value as ReportStatus
                                        )
                                    }
                                    className="h-11 w-full rounded-lg border border-white/[0.08] bg-[#0C0D10] px-3 text-sm text-white outline-none focus:border-[#BEF050]/50 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <option value="Pending">Pending</option>
                                    <option value="In Progress">In Progress</option>
                                    <option value="Resolved">Resolved</option>
                                    <option value="Rejected">Rejected</option>
                                </select>
                            </div>

                            <div className="flex justify-end border-t border-white/[0.06] pt-4 sm:pt-5">
                                <button
                                    onClick={() => setSelectedReport(null)}
                                    className="rounded-lg bg-[#BEF050] px-5 py-2.5 text-sm font-semibold text-[#0C0D10] transition hover:bg-[#d0ff70]"
                                >
                                    Done
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
