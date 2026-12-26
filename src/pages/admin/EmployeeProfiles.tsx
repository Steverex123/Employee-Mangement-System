
import { useEffect, useState } from 'react'
import {
    Plus,
    Eye,
    Pencil,
    UserRoundX,
} from 'lucide-react'

import EmployeeModal, {
    type EmployeeFormData,
} from '../admin/EmployeeModal'

import { supabase } from '../../lib/supabaseClient'
import DataTable, {
    type TableColumn,
    type TableFilter,
} from '../../components/common/DataTable'
import TableActionButton from '../../components/common/TableActionButton'

type Employee = {
    id: string
    employee_id: string
    full_name: string
    status: string
    created_at: string
    role: string
    department: string | null
    position: string | null
    account_status: string
}

type EmployeeRow = {
    id: string
    name: string
    employeeId: string
    email: string
    department: string
    position: string
    addedDate: string
    status: string
    role: string
    accountStatus: string
}

function formatDate(date: string) {
    if (!date) return '—'

    return new Date(date).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    })
}

function getEmployeeAvatarUrl(employeeId: string) {
    const { data } = supabase.storage
        .from('employee-avatars')
        .getPublicUrl(`${employeeId}/avatar`)

    return `${data.publicUrl}?t=${Date.now()}`
}

function formatEmployee(employee: Employee): EmployeeRow {
    return {
        id: employee.id,
        name: employee.full_name,
        employeeId: employee.employee_id,
        email: `${employee.employee_id.trim().toLowerCase()}@nexoralabs.com`,
        department: employee.department || '—',
        position: employee.position || '—',
        addedDate: formatDate(employee.created_at),
        status: employee.status,
        role: employee.role,
        accountStatus: employee.account_status || 'Active',
    }
}

function EmployeeAvatar({ employee }: { employee: EmployeeRow }) {
    const [imageError, setImageError] = useState(false)

    const { data } = supabase.storage
        .from('employee-avatars')
        .getPublicUrl(`${employee.id}/avatar`)

    const initials = employee.name
        .split(' ')
        .map(part => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()

    return (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#BEF050]/10 text-sm font-semibold text-[#BEF050]">
            {!imageError ? (
                <img
                    src={data.publicUrl}
                    alt={employee.name}
                    onError={() => setImageError(true)}
                    className="h-full w-full object-cover"
                />
            ) : (
                initials
            )}
        </div>
    )
}

export default function EmployeeProfiles() {
    const [employees, setEmployees] = useState<EmployeeRow[]>([])
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [showModal, setShowModal] = useState(false)
    const [modalMode, setModalMode] = useState<'add' | 'edit' | 'view'>('add')
    const [selectedEmployee, setSelectedEmployee] =
        useState<EmployeeFormData | null>(null)
    const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null)
    const [showDeactivateModal, setShowDeactivateModal] = useState(false)
    const [employeeToDeactivate, setEmployeeToDeactivate] =
        useState<EmployeeRow | null>(null)

    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')


    async function fetchEmployees(showLoader = false) {
        if (showLoader) {
            setLoading(true)
        }

        setError('')

        const { data, error } = await supabase
            .from('employees')
            .select(
                'id, employee_id, full_name, status, created_at, role, department, position, account_status'
            )
            .order('created_at', { ascending: false })

        if (error) {
            setError(error.message)
            setLoading(false)
            return
        }

        setEmployees(((data ?? []) as Employee[]).map(formatEmployee))
        setLoading(false)
    }

    useEffect(() => {
        fetchEmployees(true)
    }, [])


    useEffect(() => {
        fetchEmployees()
    }, [])

    function resetForm() {
        setSelectedEmployee(null)
        setError('')
    }

    async function handleAddEmployee(form: EmployeeFormData) {
        const cleanId = form.employee_id.trim()
        const cleanName = form.full_name.trim()
        const cleanPassword = form.password

        if (
            !cleanId ||
            !cleanName ||
            !form.department ||
            !form.position ||
            !cleanPassword
        ) {
            setError('Please fill in all required fields.')
            return
        }

        if (cleanPassword.length < 8) {
            setError('Password must contain at least 8 characters.')
            return
        }

        setSaving(true)
        setError('')

        const { data, error } = await supabase.functions.invoke(
            'create-employee',
            {
                body: {
                    employeeId: cleanId,
                    fullName: cleanName,
                    department: form.department,
                    position: form.position,
                    password: cleanPassword,
                },
            }
        )

        if (error || !data?.success) {
            let errorMessage = data?.error || 'Unable to create employee.'

            if (error) {
                try {
                    const response = await error.context.json()
                    errorMessage = response?.error || error.message
                } catch {
                    errorMessage = error.message
                }
            }

            setError(errorMessage)
            setSaving(false)
            return
        }

        setShowModal(false)
        setSelectedEmployee(null)
        setSaving(false)

        setSuccess('Employee account created successfully.')

        await fetchEmployees()
    }

    function openEmployeeModal(employee: EmployeeRow, mode: 'view' | 'edit') {
        setError('')
        setSelectedEmployeeId(employee.id)

        setSelectedEmployee({
            employee_id: employee.employeeId,
            full_name: employee.name,
            department: employee.department === '—' ? '' : employee.department,
            position: employee.position === '—' ? '' : employee.position,
            role: employee.role as 'Admin' | 'Employee',
            password: '',
        })

        setModalMode(mode)
        setShowModal(true)
    }

    async function handleModalSubmit(form: EmployeeFormData) {
        if (modalMode === 'add') {
            await handleAddEmployee(form)
            return
        }

        if (modalMode !== 'edit' || !selectedEmployeeId) return

        setSaving(true)
        setError('')
        setSuccess('')

        const { error } = await supabase
            .from('employees')
            .update({
                employee_id: form.employee_id.trim(),
                full_name: form.full_name.trim(),
                department: form.department,
                position: form.position,
                role: form.role,
            })
            .eq('id', selectedEmployeeId)

        if (error) {
            setError(error.message)
            setSaving(false)
            return
        }

        setShowModal(false)
        setSelectedEmployeeId(null)
        setSelectedEmployee(null)
        setSaving(false)
        setSuccess('Employee information updated successfully.')

        await fetchEmployees()
    }

    async function handleDeactivateEmployee() {
        if (!employeeToDeactivate) return

        setSaving(true)
        setError('')
        setSuccess('')

        const { data, error } = await supabase.functions.invoke(
            'delete-employee',
            {
                body: {
                    employeeUuid: employeeToDeactivate.id,
                },
            }
        )

        if (error || !data?.success) {
            let errorMessage = data?.error || 'Unable to delete employee.'

            if (error) {
                try {
                    const response = await error.context.json()
                    errorMessage = response?.error || error.message
                } catch {
                    errorMessage = error.message
                }
            }

            setError(errorMessage)
            setSaving(false)
            return
        }

        const employeeName = employeeToDeactivate.name

        setEmployees(previous =>
            previous.filter(employee => employee.id !== employeeToDeactivate.id)
        )

        setShowDeactivateModal(false)
        setEmployeeToDeactivate(null)
        setSaving(false)

        setSuccess(`${employeeName} has been permanently deleted.`)
    }

    const columns: TableColumn<EmployeeRow>[] = [
        {
            key: 'name',
            label: 'Employee',
            render: employee => (
                <div className="flex items-center gap-3">
                    <EmployeeAvatar employee={employee} />

                    <div>
                        <p className="font-medium text-white">{employee.name}</p>
                        <p className="text-xs text-gray-500">{employee.email}</p>
                    </div>
                </div>
            ),
            sortValue: employee => employee.name,
        },
        {
            key: 'employeeId',
            label: 'Employee ID',
            render: employee => (
                <span className="text-gray-300">{employee.employeeId}</span>
            ),
            sortValue: employee => employee.employeeId,
        },
        {
            key: 'department',
            label: 'Department',
            render: employee => (
                <span className="text-gray-300">{employee.department}</span>
            ),
            sortValue: employee => employee.department,
        },
        {
            key: 'position',
            label: 'Position',
            render: employee => (
                <span className="text-gray-300">{employee.position}</span>
            ),
            sortValue: employee => employee.position,
        },
        {
            key: 'role',
            label: 'Access Role',
            render: employee => (
                <span className="text-gray-300">{employee.role}</span>
            ),
            sortValue: employee => employee.role,
        },
        {
            key: 'addedDate',
            label: 'Added Date',
            render: employee => (
                <span className="text-gray-400">{employee.addedDate}</span>
            ),
            sortValue: employee => employee.addedDate,
        },
        {
            key: 'status',
            label: 'Status',
            render: employee => (
                <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${employee.status === 'Active'
                        ? 'bg-[#BEF050]/10 text-[#BEF050]'
                        : 'bg-gray-500/10 text-gray-400'
                        }`}
                >
                    {employee.status}
                </span>
            ),
            sortValue: employee => employee.status,
        },
        {
            key: 'actions',
            label: 'Actions',
            render: employee => (
                <div className="flex items-center gap-1">
                    <TableActionButton
                        label="View Profile"
                        icon={Eye}
                        onClick={() => openEmployeeModal(employee, 'view')}
                    />

                    <TableActionButton
                        label="Edit Employee"
                        icon={Pencil}
                        onClick={() => openEmployeeModal(employee, 'edit')}
                    />

                    <TableActionButton
                        label={
                            employee.accountStatus === 'Deactivated'
                                ? 'Already Deactivated'
                                : 'Deactivate Employee'
                        }
                        icon={UserRoundX}
                        danger
                        disabled={employee.accountStatus === 'Deactivated'}
                        onClick={() => {
                            setEmployeeToDeactivate(employee)
                            setShowDeactivateModal(true)
                        }}
                    />
                </div>
            ),
        },
    ]

    const filters: TableFilter<EmployeeRow>[] = [
        {
            label: 'Status',
            options: [
                { label: 'Active', value: 'Active' },
                { label: 'Inactive', value: 'Inactive' },
            ],
            matches: (employee, value) => employee.status === value,
        },
        {
            label: 'Department',
            options: [...new Set(
                employees
                    .map(employee => employee.department)
                    .filter(department => department !== '—')
            )].map(department => ({
                label: department,
                value: department,
            })),
            matches: (employee, value) => employee.department === value,
        },
    ]

    return (
        <div className="space-y-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-2xl font-semibold text-white">
                        Employee Profiles
                    </h1>
                    <p className="mt-1 text-sm text-gray-400">
                        Manage employee information and profiles.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => {
                        resetForm()
                        setModalMode('add')
                        setShowModal(true)
                    }}
                    className="flex items-center justify-center gap-2 rounded-lg bg-[#BEF050] px-4 py-2.5 text-sm font-semibold text-[#0C0D10] transition hover:bg-[#d0ff70]"
                >
                    <Plus size={18} />
                    Add Employee
                </button>
            </div>

            {success && (
                <div className="rounded-lg border border-[#BEF050]/20 bg-[#BEF050]/5 p-3 text-sm text-[#BEF050]">
                    {success}
                </div>
            )}

            {error && !showModal && !showDeactivateModal && (
                <div className="rounded-lg border border-red-500/20 bg-red-500/5 p-3 text-sm text-red-400">
                    {error}
                </div>
            )}

            {loading ? (
                <div className="rounded-xl border border-white/5 bg-[#121419] p-10 text-center text-sm text-gray-400">
                    Loading employees...
                </div>
            ) : (
                <DataTable
                    title="All Employees"
                    data={employees}
                    columns={columns}
                    getRowKey={employee => employee.id}
                    searchText={employee =>
                        `${employee.name} ${employee.employeeId} ${employee.email} ${employee.department} ${employee.position} ${employee.role}`
                    }
                    searchPlaceholder="Search employees..."
                    filters={filters}
                    emptyTitle="No employees found"
                    emptyDescription="Employee profiles will appear here once employee records are available."
                    minWidth="1100px"
                />
            )}

            {showModal && (
                <EmployeeModal
                    mode={modalMode}
                    employee={selectedEmployee}
                    saving={saving}
                    onClose={() => {
                        if (!saving) {
                            setShowModal(false)
                            resetForm()
                        }
                    }}
                    onSubmit={handleModalSubmit}
                />
            )}

            {showDeactivateModal && employeeToDeactivate && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#121419] p-6 shadow-2xl">
                        <div className="mb-5 flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-red-500/10">
                                <UserRoundX size={21} className="text-red-400" />
                            </div>

                            <div>
                                <h2 className="text-lg font-semibold text-white">
                                    Deactivate Employee
                                </h2>
                                <p className="text-sm text-gray-400">
                                    Confirm account deactivation
                                </p>
                            </div>
                        </div>

                        <p className="text-sm leading-relaxed text-gray-300">
                            Are you sure you want to deactivate{' '}
                            <span className="font-semibold text-white">
                                {employeeToDeactivate.name}
                            </span>
                            's account?
                        </p>

                        <p className="mt-3 rounded-lg border border-red-500/10 bg-red-500/5 p-3 text-xs leading-relaxed text-red-400">
                            This action permanently deletes the employee profile and their
                            Supabase login account. This operation cannot be undone.
                        </p>

                        <div className="mt-6 flex gap-3">
                            <button
                                type="button"
                                disabled={saving}
                                onClick={() => {
                                    setShowDeactivateModal(false)
                                    setEmployeeToDeactivate(null)
                                }}
                                className="flex-1 rounded-lg border border-white/10 px-4 py-3 text-sm font-medium text-gray-300 transition hover:bg-white/5 disabled:opacity-50"
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                disabled={saving}
                                onClick={handleDeactivateEmployee}
                                className="flex-1 rounded-lg bg-red-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-600 disabled:opacity-50"
                            >
                                {saving ? 'Deactivating...' : 'Deactivate'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
