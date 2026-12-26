
import {
    LayoutDashboard,
    Users,
    ClipboardList,
    CalendarCheck,
    FileText,
    Bell,
    Circle,
    CircleDot,
    Clock3,
    CheckCircle2,
    AlertCircle,
    UserRound,
    UserCog,
    Activity,
    Plus,
    UserPlus,
    CalendarClock,
    Flag,
    ListChecks,
    MessageSquare,
    Paperclip,
    Upload,
    RefreshCcw,
    LogIn,
    History,
    BriefcaseBusiness,
    CircleAlert,
    CheckCheck,
    LockKeyhole,
    type LucideIcon,
    AlertTriangle,
} from 'lucide-react'

import { useRef, useState } from 'react'
import { LogOut } from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'

type Role = 'Admin' | 'Employee'

type NavigationItem = {
    label: string
    icon: LucideIcon
}

type NavigationGroup = {
    title: string
    icon: LucideIcon
    items: NavigationItem[]
}

type SidebarProps = {
    role: Role
    activeItem: string
    collapsed: boolean
    onNavigate: (label: string) => void
}

const adminNavigation: NavigationGroup[] = [
    {
        title: 'Dashboard',
        icon: LayoutDashboard,
        items: [
            { label: 'Overview', icon: LayoutDashboard },
            { label: 'Active Tasks', icon: CircleDot },
            { label: 'Pending Tasks', icon: Clock3 },
            { label: 'Completed Tasks', icon: CheckCircle2 },
            { label: 'Overdue Tasks', icon: AlertCircle },
        ],
    },
    {
        title: 'Employee Management',
        icon: Users,
        items: [
            { label: 'Employee Profiles', icon: UserRound },
            { label: 'Employee Activity', icon: Activity },
            { label: 'MY Profile', icon: UserRound },
        ],
    },
    {
        title: 'Task Management',
        icon: ClipboardList,
        items: [
            { label: 'Create Tasks', icon: Plus },
        ],
    },
    {
        title: 'Reports',
        icon: Bell,
        items: [
            { label: 'Issue Reports', icon: AlertTriangle },
        ],
    },
]

const employeeNavigation: NavigationGroup[] = [
    {
        title: 'Dashboard',
        icon: LayoutDashboard,
        items: [
            { label: 'Overview', icon: LayoutDashboard },
            { label: 'My Tasks', icon: ClipboardList },
            { label: 'Pending Tasks', icon: Clock3 },
            { label: 'Completed Tasks', icon: CheckCircle2 },
        ],
    },
    {
        title: 'My Profile',
        icon: UserRound,
        items: [
            { label: 'View Profile', icon: UserRound },
        ],
    },
]

const Sidebar = ({
    role,
    activeItem,
    collapsed,
    onNavigate,
}: SidebarProps) => {
    const navigation =
        role === 'Admin' ? adminNavigation : employeeNavigation

    const [logoutProgress, setLogoutProgress] = useState(0)
    const logoutTimer = useRef<number | null>(null)
    const isLoggingOut = useRef(false)

    const startLogout = () => {
        if (isLoggingOut.current) return

        const duration = 2000
        const interval = 20
        let progress = 0

        logoutTimer.current = window.setInterval(async () => {
            progress += (interval / duration) * 100
            setLogoutProgress(Math.min(progress, 100))

            if (progress >= 100) {
                if (logoutTimer.current !== null) {
                    window.clearInterval(logoutTimer.current)
                    logoutTimer.current = null
                }

                isLoggingOut.current = true

                try {
                    // Get the currently authenticated employee
                    const { data: { session } } = await supabase.auth.getSession()

                    const sessionId = sessionStorage.getItem(
                        'employeeActivitySessionId'
                    )

                    // Record logout before signing out
                    if (session && sessionId) {
                        const { error: activityError } = await supabase
                            .from('employee_activity')
                            .insert({
                                employee_id: session.user.id,
                                activity_type: 'Logout',
                                session_id: sessionId,
                            })

                        if (activityError) {
                            console.error(
                                'Unable to record logout:',
                                activityError.message
                            )
                        }
                    }

                    sessionStorage.removeItem('employeeActivitySessionId')

                    // Sign out regardless of activity logging result
                    const { error } = await supabase.auth.signOut()

                    if (!error) {
                        window.location.href = '/login'
                    } else {
                        console.error('Logout failed:', error.message)
                        isLoggingOut.current = false
                        setLogoutProgress(0)
                    }
                } catch (error) {
                    console.error('Logout error:', error)
                    isLoggingOut.current = false
                    setLogoutProgress(0)
                }
            }
        }, interval)
    }

    const cancelLogout = () => {
        if (isLoggingOut.current) return

        if (logoutTimer.current !== null) {
            window.clearInterval(logoutTimer.current)
            logoutTimer.current = null
        }

        setLogoutProgress(0)
    }

    return (
        <aside
            className={`fixed left-0 top-0 z-40 flex h-screen flex-col border-r border-white/[0.07] bg-[#121419] transition-[width] duration-300 ${collapsed ? 'w-[76px]' : 'w-[260px]'
                }`}
        >
            {/* Brand */}
            <div
                className={`flex h-[76px] shrink-0 items-center border-b border-white/[0.07] ${collapsed ? 'justify-center px-2' : 'gap-3 px-6'
                    }`}
            >
                <img
                    src="/logo/Logo.png"
                    alt="Nexora Labs"
                    className="h-9 w-auto max-w-[145px] object-contain"
                />

                {!collapsed && (
                    <span className="whitespace-nowrap text-sm font-semibold tracking-wide text-[#F0F2F4]">
                        Nexora Lab
                    </span>
                )}
            </div>

            {/* Navigation */}
            <nav className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-5">
                {navigation.map((group) => {
                    const GroupIcon = group.icon

                    return (
                        <div key={group.title} className="mb-6">
                            {!collapsed ? (
                                <div className="mb-2 flex items-center gap-2 px-3">
                                    <GroupIcon size={15} className="text-[#BEF050]" />
                                    <span className="text-[10px] font-semibold uppercase tracking-[0.13em] text-[#777C85]">
                                        {group.title}
                                    </span>
                                </div>
                            ) : (
                                <div className="mb-3 flex justify-center">
                                    <div className="h-px w-8 bg-white/[0.09]" />
                                </div>
                            )}

                            <div className="space-y-1">
                                {group.items.map((item) => {
                                    const ItemIcon = item.icon
                                    const isActive = activeItem === item.label

                                    return (
                                        <button
                                            key={`${group.title}-${item.label}`}
                                            type="button"
                                            onClick={() => onNavigate(item.label)}
                                            title={collapsed ? item.label : undefined}
                                            className={`group relative flex w-full items-center rounded-lg py-2.5 text-left transition-all duration-200 ${collapsed
                                                ? 'justify-center px-2'
                                                : 'gap-3 px-3'
                                                } ${isActive
                                                    ? 'bg-[#BEF050]/[0.10] text-[#BEF050]'
                                                    : 'text-[#9297A0] hover:bg-white/[0.045] hover:text-[#F0F2F4]'
                                                }`}
                                        >
                                            {isActive && (
                                                <span className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full bg-[#BEF050]" />
                                            )}

                                            <ItemIcon
                                                size={17}
                                                strokeWidth={isActive ? 2.2 : 1.8}
                                                className="shrink-0"
                                            />

                                            {!collapsed && (
                                                <span
                                                    className={`truncate text-[12px] ${isActive
                                                        ? 'font-semibold'
                                                        : 'font-medium'
                                                        }`}
                                                >
                                                    {item.label}
                                                </span>
                                            )}

                                            {collapsed && (
                                                <span className="pointer-events-none absolute left-[65px] z-50 hidden whitespace-nowrap rounded-md border border-white/10 bg-[#1A1D23] px-3 py-2 text-xs text-white shadow-xl group-hover:block">
                                                    {item.label}
                                                </span>
                                            )}
                                        </button>
                                    )
                                })}
                            </div>
                        </div>
                    )
                })}
            </nav>

            {/* Sidebar Footer */}
            <div className="shrink-0 border-t border-white/[0.07] p-4">
                <div
                    className={`flex items-center rounded-lg bg-white/[0.035] ${collapsed ? 'justify-center p-2' : 'gap-3 px-3 py-3'
                        }`}
                >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#BEF050]/10 text-[#BEF050]">
                        <Circle size={15} />
                    </div>

                    {!collapsed && (
                        <div className="min-w-0">
                            <p className="text-xs font-medium text-[#F0F2F4]">
                                Nexora Workspace
                            </p>
                            <p className="mt-0.5 text-[10px] text-[#777C85]">
                                {role === 'Admin' ? 'Admin Portal' : 'Employee Portal'}
                            </p>
                        </div>
                    )}
                </div>
            </div>
            {/* Hold to Logout */}
            <div className="shrink-0 border-t border-white/[0.07] p-4">
                <button
                    type="button"
                    onMouseDown={startLogout}
                    onMouseUp={cancelLogout}
                    onMouseLeave={cancelLogout}
                    onTouchStart={startLogout}
                    onTouchEnd={cancelLogout}
                    onContextMenu={(e) => e.preventDefault()}
                    title={collapsed ? 'Hold to logout' : undefined}
                    className={`relative flex w-full items-center overflow-hidden rounded-lg border border-red-500/10 py-2.5 text-red-400 transition-colors duration-200 select-none ${collapsed ? 'justify-center px-2' : 'gap-3 px-3'
                        }`}
                >
                    {/* Progress Background */}
                    <div
                        className="absolute inset-y-0 left-0 bg-red-500/15 transition-none"
                        style={{ width: `${logoutProgress}%` }}
                    />

                    <LogOut size={17} className="relative z-10 shrink-0" />

                    {!collapsed && (
                        <span className="relative z-10 text-[12px] font-medium">
                            {logoutProgress > 0
                                ? `Hold to logout ${Math.floor(logoutProgress)}%`
                                : 'Hold to Logout'}
                        </span>
                    )}
                </button>
            </div>
        </aside>
    )
}

export default Sidebar
