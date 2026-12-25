
import { useEffect, useState } from 'react'
import { X } from 'lucide-react'

export type EmployeeFormData = {
  employee_id: string
  full_name: string
  department: string
  position: string
  role: 'Admin' | 'Employee'
  password: string
}

type EmployeeModalProps = {
  mode: 'add' | 'edit' | 'view'
  employee?: EmployeeFormData | null
  saving?: boolean
  onClose: () => void
  onSubmit: (data: EmployeeFormData) => void
}

const emptyForm: EmployeeFormData = {
  employee_id: '',
  full_name: '',
  department: 'Tech',
  position: 'Junior',
  role: 'Employee',
  password: '',
}

export default function EmployeeModal({
  mode,
  employee,
  saving = false,
  onClose,
  onSubmit,
}: EmployeeModalProps) {
  const [form, setForm] = useState<EmployeeFormData>(emptyForm)

  const readOnly = mode === 'view'

  useEffect(() => {
    setForm(employee ? { ...employee } : emptyForm)
  }, [employee, mode])

  const updateField = (
    field: keyof EmployeeFormData,
    value: string
  ) => {
    setForm(previous => ({ ...previous, [field]: value }))
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSubmit(form)
  }

  const inputClass =
    'w-full rounded-xl border border-white/10 bg-[#0C0D10] px-4 py-3 text-sm text-white outline-none transition focus:border-[#BEF050] disabled:cursor-not-allowed disabled:opacity-60'

  const labelClass = 'mb-2 block text-sm font-medium text-gray-300'

  const title =
    mode === 'add'
      ? 'Add Employee'
      : mode === 'edit'
        ? 'Edit Employee'
        : 'Employee Details'

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-3 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="my-auto w-full max-w-md overflow-hidden rounded-2xl border border-white/10 bg-[#121419] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-lg font-semibold text-white">{title}</h2>
            <p className="mt-1 text-xs text-gray-500">
              {mode === 'add'
                ? 'Create a new employee profile.'
                : mode === 'edit'
                  ? 'Update employee information.'
                  : 'View employee information.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-gray-400 transition hover:bg-white/5 hover:text-white"
          >
            <X size={19} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="max-h-[65dvh] space-y-4 overflow-y-auto p-5 sm:p-6">
            <div>
              <label className={labelClass}>Employee ID</label>
              <input
                required
                value={form.employee_id}
                disabled={readOnly || saving}
                onChange={e => updateField('employee_id', e.target.value)}
                className={inputClass}
                placeholder="e.g. NX001"
              />
            </div>

            <div>
              <label className={labelClass}>Full Name</label>
              <input
                required
                value={form.full_name}
                disabled={readOnly || saving}
                onChange={e => updateField('full_name', e.target.value)}
                className={inputClass}
                placeholder="Employee full name"
              />
            </div>

            {mode === 'add' && (
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-300">
                  Password
                </label>

                <input
                  type="password"
                  value={form.password}
                  onChange={event => updateField('password', event.target.value)}
                  placeholder="Enter employee password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  className="w-full rounded-lg border border-white/10 bg-[#0C0D10] px-4 py-3 text-sm text-white outline-none transition focus:border-[#BEF050]"
                />

                <p className="mt-1 text-xs text-gray-500">
                  Minimum 8 characters.
                </p>
              </div>
            )}

            <div>
              <label className={labelClass}>Department</label>
              <select
                value={form.department}
                disabled={readOnly || saving}
                onChange={e => updateField('department', e.target.value)}
                className={inputClass}
              >
                <option value="BA">BA</option>
                <option value="Tech">Tech</option>
              </select>
            </div>

            <div>
              <label className={labelClass}>Position</label>
              <select
                value={form.position}
                disabled={readOnly || saving}
                onChange={e => updateField('position', e.target.value)}
                className={inputClass}
              >
                <option value="Team Leader">Team Leader</option>
                <option value="Junior">Junior</option>
                <option value="Technical Head">Technical Head</option>
              </select>
            </div>

            <div>
              <label className={labelClass}>Access Role</label>
              <select
                value={form.role}
                disabled={readOnly || saving}
                onChange={e => updateField('role', e.target.value)}
                className={inputClass}
              >
                <option value="Employee">Employee</option>
                <option value="Admin">Admin</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-white/10 px-5 py-4 sm:px-6">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-gray-300 transition hover:bg-white/5"
            >
              {readOnly ? 'Close' : 'Cancel'}
            </button>

            {!readOnly && (
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#BEF050] px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-[#cfff68] disabled:opacity-50"
              >
                {saving
                  ? 'Saving...'
                  : mode === 'add'
                    ? 'Create Employee'
                    : 'Save Changes'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}
