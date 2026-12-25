
import React, { useState } from 'react'
import {
    Eye,
    EyeOff,
    UserRound,
    LockKeyhole,
    ArrowRight,
    ChevronDown,
    Activity,
} from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'

const Login = () => {
    const [showPassword, setShowPassword] = useState(false)

    const [employeeId, setEmployeeId] = useState(
        () => localStorage.getItem('employeeId') || ''
    )

    const [password, setPassword] = useState('')

    const [status, setStatus] = useState(
        () => localStorage.getItem('employeeStatus') || ''
    )

    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    localStorage.removeItem('password')


    const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()

        setError('')
        setLoading(true)

        try {
            const email = `${employeeId.trim().toLowerCase()}@nexoralabs.com`

            // Authenticate employee
            const { data, error: authError } =
                await supabase.auth.signInWithPassword({
                    email,
                    password,
                })

            if (authError) {
                setError('Invalid Employee ID or Password.')
                return
            }

            // Verify employee record
            const { data: employee, error: profileError } = await supabase
                .from('employees')
                .select('employee_id, full_name, status, role')
                .eq('id', data.user.id)
                .single()

            if (
                profileError ||
                !employee ||
                employee.employee_id.toLowerCase() !== employeeId.trim().toLowerCase()
            ) {
                await supabase.auth.signOut()
                setError('Employee profile not found. Contact your administrator.')
                return
            }

            // Update employee status in Supabase
            const { error: updateError } = await supabase
                .from('employees')
                .update({ status: status })
                .eq('id', data.user.id)

            if (updateError) {
                await supabase.auth.signOut()
                setError('Unable to update employee status. Please try again.')
                return
            }


            // Record employee login activity
            const sessionId = crypto.randomUUID()

            const { error: activityError } = await supabase
                .from('employee_activity')
                .insert({
                    employee_id: data.user.id,
                    activity_type: 'Login',
                    session_id: sessionId,
                })

            if (activityError) {
                console.error('Unable to record login activity:', activityError.message)
            } else {
                sessionStorage.setItem('employeeActivitySessionId', sessionId)
            }

            // Continue to dashboard
            if (employee.role === 'Admin') {
                window.location.href = '/admin'
            } else {
                window.location.href = '/employee'
            }


        } catch {
            setError('Something went wrong. Please try again.')
        } finally {
            setLoading(false)
        }
    }


    return (
        <main className="relative min-h-screen w-full overflow-hidden bg-[#0C0D10] text-[#F0F2F4] flex items-center justify-center px-4 py-10 sm:px-6">

            <div className="pointer-events-none absolute -top-40 -left-40 h-96 w-96 rounded-full bg-[#BEF050]/[0.07] blur-[120px]" />
            <div className="pointer-events-none absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-[#BEF050]/[0.05] blur-[120px]" />

            <section className="relative z-10 w-full max-w-[440px]">

                <div className="mb-10 text-center">
                    <div className="mx-auto mb-5 flex items-center justify-center">
                        <img
                            src="/logo/Logo.png"
                            alt="Nexora Labs"
                            className="h-16 w-auto max-w-[200px] object-contain drop-shadow-[0_0_20px_rgba(190,240,80,0.12)]"
                        />
                    </div>

                    <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                        Welcome back
                    </h1>

                    <p className="mt-2 text-sm text-[#858990]">
                        Sign in to access your employee dashboard.
                    </p>
                </div>

                <div className="rounded-2xl border border-white/[0.08] bg-[#121419]/90 p-6 shadow-[0_20px_80px_rgba(0,0,0,0.45),0_0_50px_rgba(190,240,80,0.035)] backdrop-blur-xl sm:p-8">

                    <form onSubmit={handleLogin} className="space-y-5">

                        <div>
                            <label className="mb-2 block text-sm font-medium text-[#F0F2F4]">
                                Employee ID
                            </label>

                            <div className="relative">
                                <UserRound size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#BEF050]" />

                                <input
                                    type="text"
                                    value={employeeId}
                                    onChange={(e) => {
                                        setEmployeeId(e.target.value)
                                        localStorage.setItem('employeeId', e.target.value)
                                    }}
                                    placeholder="Enter your employee ID"
                                    autoComplete="username"
                                    required
                                    className="w-full rounded-xl border border-white/[0.09] bg-[#0C0D10] py-3.5 pl-12 pr-4 text-sm text-[#F0F2F4] outline-none transition-all placeholder:text-[#646970] hover:border-white/20 focus:border-[#BEF050]/60 focus:shadow-[0_0_0_3px_rgba(190,240,80,0.08)]"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium text-[#F0F2F4]">
                                Password
                            </label>

                            <div className="relative">
                                <LockKeyhole size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#BEF050]" />

                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    value={password}
                                    onChange={(e) => {
                                        setPassword(e.target.value)
                                    }}
                                    placeholder="Enter your password"
                                    autoComplete="current-password"
                                    required
                                    className="w-full rounded-xl border border-white/[0.09] bg-[#0C0D10] py-3.5 pl-12 pr-12 text-sm text-[#F0F2F4] outline-none transition-all placeholder:text-[#646970] hover:border-white/20 focus:border-[#BEF050]/60 focus:shadow-[0_0_0_3px_rgba(190,240,80,0.08)]"
                                />

                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#858990] transition-colors hover:text-[#BEF050]"
                                >
                                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                                </button>
                            </div>
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium text-[#F0F2F4]">
                                Employee Status
                            </label>

                            <div className="relative">
                                <Activity size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#BEF050]" />

                                <select
                                    value={status}
                                    onChange={(e) => {
                                        setStatus(e.target.value)
                                        localStorage.setItem('employeeStatus', e.target.value)
                                    }}
                                    className="w-full appearance-none rounded-xl border border-white/[0.09] bg-[#0C0D10] py-3.5 pl-12 pr-12 text-sm text-[#F0F2F4] outline-none transition-all hover:border-white/20 focus:border-[#BEF050]/60 focus:shadow-[0_0_0_3px_rgba(190,240,80,0.08)]"
                                >
                                    <option value="">Select Status</option>
                                    <option value="Active">Active</option>
                                    <option value="Inactive">Inactive</option>
                                </select>

                                <ChevronDown size={18} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#858990]" />
                            </div>
                        </div>

                        {error && (
                            <div className="rounded-lg border border-red-500/20 bg-red-500/[0.08] px-4 py-3 text-sm text-red-400">
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="group mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#BEF050] py-3.5 text-sm font-semibold text-[#0C0D10] shadow-[0_5px_25px_rgba(190,240,80,0.12)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#cdf878] hover:shadow-[0_8px_35px_rgba(190,240,80,0.22)] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {loading ? 'Signing in...' : 'Sign In'}

                            {!loading && <ArrowRight size={18} className="transition-transform duration-300 group-hover:translate-x-1" />}
                        </button>

                    </form>

                    <div className="mt-7 border-t border-white/[0.07] pt-5 text-center">
                        <p className="text-xs text-[#737780]">
                            Having trouble signing in? Contact your administrator.
                        </p>
                    </div>
                </div>

                <p className="mt-7 text-center text-xs tracking-wide text-[#555961]">
                    EMPLOYEE MANAGEMENT SYSTEM
                    <span className="mx-2 text-[#BEF050]">·</span>
                    SECURE ACCESS
                </p>

            </section>
        </main>
    )
}

export default Login
