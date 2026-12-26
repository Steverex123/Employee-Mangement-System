
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { supabase } from '../../lib/supabaseClient'

import {
    UserRound,
    Camera,
    BriefcaseBusiness,
    Building2,
    BadgeCheck,
    LockKeyhole,
    Save,
    Loader2,
} from 'lucide-react'

type Employee = {
    id: string
    employee_id: string
    full_name: string
    status: string
    role: string
    department: string
    position: string
    account_status: string
}

const EmployeeProfile = () => {
    const [employee, setEmployee] = useState<Employee | null>(null)
    const [avatarUrl, setAvatarUrl] = useState('')
    const [loading, setLoading] = useState(true)
    const [uploading, setUploading] = useState(false)
    const [savingPassword, setSavingPassword] = useState(false)

    const [newPassword, setNewPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')

    const [message, setMessage] = useState('')
    const [error, setError] = useState('')

    useEffect(() => {
        const fetchProfile = async () => {
            setLoading(true)
            setError('')

            const { data: { user }, error: authError } =
                await supabase.auth.getUser()

            if (authError || !user) {
                setError('Unable to identify your account.')
                setLoading(false)
                return
            }

            const { data, error: profileError } = await supabase
                .from('employees')
                .select(`
                    id,
                    employee_id,
                    full_name,
                    status,
                    role,
                    department,
                    position,
                    account_status
                `)
                .eq('id', user.id)
                .single()

            if (profileError || !data) {
                setError(profileError?.message ?? 'Profile not found.')
                setLoading(false)
                return
            }

            setEmployee(data)

            const { data: imageData } = supabase.storage
                .from('employee-avatars')
                .getPublicUrl(`${user.id}/avatar`)

            setAvatarUrl(`${imageData.publicUrl}?t=${Date.now()}`)

            setLoading(false)
        }

        fetchProfile()
    }, [])

    const handlePhotoUpload = async (
        event: ChangeEvent<HTMLInputElement>
    ) => {
        const file = event.target.files?.[0]
        if (!file) return

        setMessage('')
        setError('')

        if (!file.type.startsWith('image/')) {
            setError('Please select a valid image.')
            return
        }

        if (file.size > 5 * 1024 * 1024) {
            setError('Image size must be less than 5MB.')
            return
        }

        setUploading(true)

        const { data: { user } } = await supabase.auth.getUser()

        if (!user) {
            setError('Please log in again.')
            setUploading(false)
            return
        }

        const { error: uploadError } = await supabase.storage
            .from('employee-avatars')
            .upload(`${user.id}/avatar`, file, {
                upsert: true,
                contentType: file.type,
            })

        if (uploadError) {
            setError(uploadError.message)
            setUploading(false)
            return
        }

        const { data } = supabase.storage
            .from('employee-avatars')
            .getPublicUrl(`${user.id}/avatar`)

        const updatedAvatarUrl = `${data.publicUrl}?t=${Date.now()}`

        setAvatarUrl(updatedAvatarUrl)

        window.dispatchEvent(
            new CustomEvent('employee-avatar-updated', {
                detail: updatedAvatarUrl,
            })
        )

        setMessage('Profile photo updated successfully.')

        setUploading(false)
        event.target.value = ''
    }

    const handlePasswordChange = async (
        event: FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault()

        setMessage('')
        setError('')

        if (newPassword.length < 8) {
            setError('Password must contain at least 8 characters.')
            return
        }

        if (newPassword !== confirmPassword) {
            setError('Passwords do not match.')
            return
        }

        setSavingPassword(true)

        const { error: passwordError } = await supabase.auth.updateUser({
            password: newPassword,
        })

        if (passwordError) {
            setError(passwordError.message)
        } else {
            setMessage('Password updated successfully.')
            setNewPassword('')
            setConfirmPassword('')
        }

        setSavingPassword(false)
    }

    if (loading) {
        return (
            <div className="flex min-h-[300px] items-center justify-center">
                <Loader2 className="animate-spin text-[#BEF050]" size={25} />
            </div>
        )
    }

    if (!employee) {
        return (
            <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-5 text-sm text-red-400">
                {error || 'Unable to load your profile.'}
            </div>
        )
    }

    const initials = employee.full_name
        .split(' ')
        .map((name) => name[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()

    return (
        <div className="w-full space-y-6">

            <div>
                <h1 className="text-xl font-semibold tracking-tight text-[#F0F2F4] sm:text-2xl">
                    My Profile
                </h1>

                <p className="mt-1 text-xs text-[#858990] sm:text-sm">
                    View your employee information and manage your account.
                </p>
            </div>

            {message && (
                <div className="rounded-lg border border-[#BEF050]/20 bg-[#BEF050]/5 px-4 py-3 text-sm text-[#BEF050]">
                    {message}
                </div>
            )}

            {error && (
                <div className="rounded-lg border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-400">
                    {error}
                </div>
            )}

            {/* Profile Header */}
            <div className="rounded-xl border border-white/[0.07] bg-[#121419] p-5 sm:p-6">
                <div className="flex flex-wrap items-center gap-5">

                    <div className="relative">
                        <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-2 border-[#BEF050]/30 bg-[#20242B] text-2xl font-semibold text-[#BEF050]">
                            {avatarUrl ? (
                                <img
                                    src={avatarUrl}
                                    alt="Profile"
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                initials || <UserRound size={35} />
                            )}
                        </div>

                        <label className="absolute bottom-0 right-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#121419] bg-[#BEF050] text-[#121419]">
                            {uploading ? (
                                <Loader2 size={15} className="animate-spin" />
                            ) : (
                                <Camera size={15} />
                            )}

                            <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={handlePhotoUpload}
                                disabled={uploading}
                            />
                        </label>
                    </div>

                    <div className="min-w-0 flex-1">
                        <h2 className="text-lg font-semibold text-[#F0F2F4]">
                            {employee.full_name}
                        </h2>

                        <p className="mt-1 text-sm text-[#858990]">
                            {employee.position || 'No position assigned'}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center gap-2">
                            <span className="rounded-md border border-white/[0.07] bg-white/[0.03] px-2.5 py-1 text-xs text-[#A1A5AD]">
                                {employee.employee_id}
                            </span>

                            <span className="rounded-md bg-[#BEF050]/10 px-2.5 py-1 text-xs text-[#BEF050]">
                                {employee.account_status || 'Unknown'}
                            </span>
                        </div>

                        <p className="mt-2 text-xs text-[#858990]">
                            JPG, PNG or other image formats · Maximum 5MB
                        </p>
                    </div>
                </div>
            </div>

            {/* Employee Information */}
            <div className="rounded-xl border border-white/[0.07] bg-[#121419] p-5 sm:p-6">

                <div className="mb-5">
                    <h2 className="text-base font-semibold text-[#F0F2F4]">
                        Employee Information
                    </h2>

                    <p className="mt-1 text-xs text-[#858990]">
                        Your assigned employee details.
                    </p>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">

                    <div>
                        <label className="mb-2 block text-xs text-[#858990]">
                            Full Name
                        </label>

                        <div className="flex items-center gap-3 rounded-lg border border-white/[0.07] bg-[#0D0F13] px-3 py-3">
                            <UserRound size={17} className="text-[#BEF050]" />
                            <span className="text-sm text-[#E5E7EB]">
                                {employee.full_name || 'Not provided'}
                            </span>
                        </div>
                    </div>

                    <div>
                        <label className="mb-2 block text-xs text-[#858990]">
                            Employee ID
                        </label>

                        <div className="flex items-center gap-3 rounded-lg border border-white/[0.07] bg-[#0D0F13] px-3 py-3">
                            <BadgeCheck size={17} className="text-[#BEF050]" />
                            <span className="text-sm text-[#E5E7EB]">
                                {employee.employee_id || 'Not assigned'}
                            </span>
                        </div>
                    </div>

                    <div>
                        <label className="mb-2 block text-xs text-[#858990]">
                            Job / Designation
                        </label>

                        <div className="flex items-center gap-3 rounded-lg border border-white/[0.07] bg-[#0D0F13] px-3 py-3">
                            <BriefcaseBusiness size={17} className="text-[#BEF050]" />
                            <span className="text-sm text-[#E5E7EB]">
                                {employee.position || 'Not assigned'}
                            </span>
                        </div>
                    </div>

                    <div>
                        <label className="mb-2 block text-xs text-[#858990]">
                            Department
                        </label>

                        <div className="flex items-center gap-3 rounded-lg border border-white/[0.07] bg-[#0D0F13] px-3 py-3">
                            <Building2 size={17} className="text-[#BEF050]" />
                            <span className="text-sm text-[#E5E7EB]">
                                {employee.department || 'Not assigned'}
                            </span>
                        </div>
                    </div>

                    <div>
                        <label className="mb-2 block text-xs text-[#858990]">
                            Employee Role
                        </label>

                        <div className="rounded-lg border border-white/[0.07] bg-[#0D0F13] px-3 py-3 text-sm text-[#E5E7EB]">
                            {employee.role || 'Not assigned'}
                        </div>
                    </div>

                    <div>
                        <label className="mb-2 block text-xs text-[#858990]">
                            Employment Status
                        </label>

                        <div className="rounded-lg border border-white/[0.07] bg-[#0D0F13] px-3 py-3 text-sm text-[#E5E7EB]">
                            {employee.status || 'Not provided'}
                        </div>
                    </div>

                </div>
            </div>

            {/* Password Settings */}
            <div className="rounded-xl border border-white/[0.07] bg-[#121419] p-5 sm:p-6">

                <div className="mb-5 flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#BEF050]/10">
                        <LockKeyhole size={19} className="text-[#BEF050]" />
                    </div>

                    <div>
                        <h2 className="text-base font-semibold text-[#F0F2F4]">
                            Account Security
                        </h2>

                        <p className="mt-1 text-xs text-[#858990]">
                            Change your account password.
                        </p>
                    </div>
                </div>

                <form onSubmit={handlePasswordChange} className="space-y-4">

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <label className="mb-2 block text-xs text-[#858990]">
                                New Password
                            </label>

                            <input
                                type="password"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                placeholder="Enter new password"
                                minLength={8}
                                required
                                className="w-full rounded-lg border border-white/[0.08] bg-[#0D0F13] px-3 py-3 text-sm text-[#E5E7EB] outline-none focus:border-[#BEF050]/50"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-xs text-[#858990]">
                                Confirm New Password
                            </label>

                            <input
                                type="password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                placeholder="Confirm new password"
                                minLength={8}
                                required
                                className="w-full rounded-lg border border-white/[0.08] bg-[#0D0F13] px-3 py-3 text-sm text-[#E5E7EB] outline-none focus:border-[#BEF050]/50"
                            />
                        </div>
                    </div>

                    <div className="flex justify-end">
                        <button
                            type="submit"
                            disabled={savingPassword}
                            className="flex items-center gap-2 rounded-lg bg-[#BEF050] px-4 py-2.5 text-sm font-semibold text-[#121419] transition hover:bg-[#d0ff70] disabled:opacity-50"
                        >
                            {savingPassword ? (
                                <Loader2 size={16} className="animate-spin" />
                            ) : (
                                <Save size={16} />
                            )}

                            {savingPassword ? 'Updating...' : 'Update Password'}
                        </button>
                    </div>

                </form>
            </div>

        </div>
    )
}

export default EmployeeProfile
