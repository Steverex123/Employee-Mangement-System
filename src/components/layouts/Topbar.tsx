
import { useEffect, useState } from 'react'
import {
    Menu,
    Search,
    Bell,
    CalendarDays,
    UserRound,
    CheckCheck,
    ClipboardList,
    Clock3,
    Upload,
    RefreshCcw,
    Trash2,
    X,
    type LucideIcon,
} from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'

type TopbarProps = {
    activeTab: string
    onToggleSidebar: () => void
}

type EmployeeProfile = {
    full_name: string
    employee_id: string
    status: string
}

type NotificationItem = {
    id: string
    title: string
    description: string
    time: string
    icon: LucideIcon
    read: boolean
    created_at: string
}

const Topbar = ({ activeTab, onToggleSidebar }: TopbarProps) => {
    const [searchOpen, setSearchOpen] = useState(false)
    const [searchQuery, setSearchQuery] = useState('')
    const [notificationsOpen, setNotificationsOpen] = useState(false)
    const [profileOpen, setProfileOpen] = useState(false)

    const [notifications, setNotifications] = useState<NotificationItem[]>([])
    const [notificationError, setNotificationError] = useState('')
    const [deletingNotificationId, setDeletingNotificationId] =
        useState<string | null>(null)
    const [clearingNotifications, setClearingNotifications] = useState(false)
    const [currentEmployeeId, setCurrentEmployeeId] = useState<string | null>(null)
    const [employee, setEmployee] = useState<EmployeeProfile | null>(null)
    const [avatarUrl, setAvatarUrl] = useState('')

    useEffect(() => {
        let isMounted = true

        const fetchEmployee = async () => {
            try {
                const {
                    data: { session },
                    error: sessionError,
                } = await supabase.auth.getSession()

                if (sessionError || !session?.user) return

                const { data, error } = await supabase
                    .from('employees')
                    .select('full_name, employee_id, status')
                    .eq('id', session.user.id)
                    .single()

                if (error) {
                    console.error('Employee profile error:', error.message)
                    return
                }

                const { data: imageData } = supabase.storage
                    .from('employee-avatars')
                    .getPublicUrl(`${session.user.id}/avatar`)

                if (isMounted) {
                    setEmployee(data as EmployeeProfile)
                    setAvatarUrl(`${imageData.publicUrl}?t=${Date.now()}`)
                }
            } catch (error) {
                console.error('Employee profile error:', error)
            }
        }

        fetchEmployee()

        window.addEventListener(
            'employee-avatar-updated',
            fetchEmployee
        )

        return () => {
            isMounted = false

            window.removeEventListener(
                'employee-avatar-updated',
                fetchEmployee
            )
        }
    }, [])

    useEffect(() => {
        let channel: ReturnType<typeof supabase.channel> | null = null
        let isMounted = true

        const fetchNotifications = async () => {
            const {
                data: { session },
                error: sessionError,
            } = await supabase.auth.getSession()

            if (sessionError || !session?.user || !isMounted) return

            const employeeId = session.user.id

            setCurrentEmployeeId(employeeId)

            const { data, error } = await supabase
                .from('notifications')
                .select('id, title, message, is_read, created_at')
                .eq('employee_id', employeeId)
                .order('created_at', { ascending: false })
                .limit(30)

            if (error) {
                console.error('Notification fetch error:', error.message)
                return
            }

            if (isMounted) {
                setNotifications(
                    (data ?? []).map((item) => ({
                        id: item.id,
                        title: item.title,
                        description: item.message,
                        time: new Date(item.created_at).toLocaleString(),
                        icon: Bell,
                        read: item.is_read,
                        created_at: item.created_at,
                    }))
                )
            }

            channel = supabase
                .channel(`employee-notifications-${employeeId}`)
                .on(
                    'postgres_changes',
                    {
                        event: 'INSERT',
                        schema: 'public',
                        table: 'notifications',
                        filter: `employee_id=eq.${employeeId}`,
                    },
                    (payload) => {
                        const item = payload.new as {
                            id: string
                            title: string
                            message: string
                            is_read: boolean
                            created_at: string
                        }

                        if (!isMounted) return

                        setNotifications((current) => [
                            {
                                id: item.id,
                                title: item.title,
                                description: item.message,
                                time: new Date(item.created_at).toLocaleString(),
                                icon: Bell,
                                read: item.is_read,
                                created_at: item.created_at,
                            },
                            ...current,
                        ].slice(0, 30))
                    }
                )
                .on(
                    'postgres_changes',
                    {
                        event: 'DELETE',
                        schema: 'public',
                        table: 'notifications',
                        filter: `employee_id=eq.${employeeId}`,
                    },
                    (payload) => {
                        const deletedNotification = payload.old as {
                            id: string
                        }

                        if (!isMounted) return

                        setNotifications((current) =>
                            current.filter(
                                (notification) =>
                                    notification.id !== deletedNotification.id
                            )
                        )
                    }
                )
                .subscribe()
        }

        fetchNotifications()

        return () => {
            isMounted = false

            if (channel) {
                supabase.removeChannel(channel)
            }
        }
    }, [])

    const unreadCount = notifications.filter(
        (notification) => !notification.read
    ).length

    const markAllAsRead = async () => {
        if (!currentEmployeeId) return

        const { error } = await supabase
            .from('notifications')
            .update({ is_read: true })
            .eq('employee_id', currentEmployeeId)
            .eq('is_read', false)

        if (error) {
            console.error('Unable to mark notifications as read:', error.message)
            return
        }

        setNotifications((current) =>
            current.map((notification) => ({
                ...notification,
                read: true,
            }))
        )
    }

    const deleteNotification = async (notificationId: string) => {
        if (!currentEmployeeId) return

        setDeletingNotificationId(notificationId)
        setNotificationError('')

        const { error } = await supabase
            .from('notifications')
            .delete()
            .eq('id', notificationId)
            .eq('employee_id', currentEmployeeId)

        if (error) {
            setNotificationError(error.message)
            setDeletingNotificationId(null)
            return
        }

        setNotifications((current) =>
            current.filter(
                (notification) => notification.id !== notificationId
            )
        )
        setDeletingNotificationId(null)
    }

    const clearNotifications = async () => {
        if (!currentEmployeeId) return

        setClearingNotifications(true)
        setNotificationError('')

        const { error } = await supabase
            .from('notifications')
            .delete()
            .eq('employee_id', currentEmployeeId)

        if (error) {
            setNotificationError(error.message)
            setClearingNotifications(false)
            return
        }

        setNotifications([])
        setClearingNotifications(false)
    }

    return (
        <header className="sticky top-0 z-40 flex h-[76px] items-center justify-between gap-4 border-b border-white/[0.07] bg-[#0C0D10]/90 px-4 backdrop-blur-xl sm:px-6 lg:px-8">

            {/* Left: Toggle + Breadcrumb */}
            <div className="flex min-w-0 items-center gap-4">
                <button
                    type="button"
                    onClick={onToggleSidebar}
                    aria-label="Toggle sidebar"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#9297A0] transition-colors hover:bg-white/[0.06] hover:text-[#BEF050]"
                >
                    <Menu size={20} />
                </button>

                <div className="flex min-w-0 items-center gap-2 text-sm">
                    <span className="hidden text-[#777C85] sm:inline">
                        Workspace
                    </span>

                    <span className="hidden text-[#4E535B] sm:inline">
                        /
                    </span>

                    <span className="truncate font-medium text-[#F0F2F4]">
                        {activeTab}
                    </span>
                </div>
            </div>

            {/* Right: Actions */}
            <div className="flex shrink-0 items-center gap-2">

                {/* Expandable Search */}
                <div className={`flex items-center overflow-hidden rounded-lg border transition-all duration-300 ${searchOpen
                    ? 'w-[190px] border-white/[0.12] bg-[#121419] sm:w-[260px]'
                    : 'w-9 border-transparent'
                    }`}>
                    {searchOpen && (
                        <input
                            type="text"
                            autoFocus
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search workspace..."
                            className="min-w-0 flex-1 bg-transparent py-2 pl-3 text-xs text-[#F0F2F4] outline-none placeholder:text-[#646970]"
                        />
                    )}

                    <button
                        type="button"
                        onClick={() => {
                            setSearchOpen((open) => !open)
                            setSearchQuery('')
                        }}
                        aria-label={searchOpen ? 'Close search' : 'Open search'}
                        className="flex h-9 w-9 shrink-0 items-center justify-center text-[#9297A0] transition-colors hover:text-[#BEF050]"
                    >
                        {searchOpen ? <X size={18} /> : <Search size={18} />}
                    </button>
                </div>

                {/* Notifications */}
                <div
                    className="relative"
                >
                    <button
                        type="button"
                        onClick={() => setNotificationsOpen((open) => !open)}
                        aria-label="Notifications"
                        className="relative flex h-9 w-9 items-center justify-center rounded-lg text-[#9297A0] transition-colors hover:bg-white/[0.06] hover:text-[#BEF050]"
                    >
                        <Bell size={19} />

                        {unreadCount > 0 && (
                            <span className="absolute right-1 top-1 flex h-[15px] min-w-[15px] items-center justify-center rounded-full bg-[#BEF050] px-1 text-[9px] font-bold text-[#0C0D10]">
                                {unreadCount}
                            </span>
                        )}
                    </button>

                    {notificationsOpen && (
                        <div
                            className={`absolute right-0 top-full z-50 mt-2 w-[320px] overflow-hidden rounded-xl border border-white/[0.09] bg-[#15181E] shadow-[0_15px_60px_rgba(0,0,0,0.5)] sm:w-[360px] origin-top-right transition-all duration-300 ease-out ${notificationsOpen
                                ? 'visible translate-y-0 scale-100 opacity-100'
                                : 'invisible -translate-y-2 scale-95 opacity-0 pointer-events-none'
                                }`}
                        >
                            <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-4">
                                <div>
                                    <h3 className="text-sm font-semibold text-[#F0F2F4]">
                                        Notifications
                                    </h3>
                                    <p className="mt-1 text-[10px] text-[#777C85]">
                                        {unreadCount} unread notifications
                                    </p>
                                </div>

                                <div className="flex items-center gap-3">
                                    <button
                                        type="button"
                                        onClick={markAllAsRead}
                                        disabled={notifications.length === 0}
                                        className="flex items-center gap-1.5 text-[10px] font-medium text-[#BEF050] transition-colors hover:text-[#D6FF85] disabled:opacity-40"
                                    >
                                        <CheckCheck size={13} />
                                        Read all
                                    </button>

                                    <button
                                        type="button"
                                        onClick={clearNotifications}
                                        disabled={
                                            notifications.length === 0 ||
                                            clearingNotifications
                                        }
                                        className="flex items-center gap-1.5 text-[10px] font-medium text-red-400 transition-colors hover:text-red-300 disabled:opacity-40"
                                    >
                                        <Trash2 size={13} />
                                        {clearingNotifications
                                            ? 'Clearing...'
                                            : 'Clear all'}
                                    </button>
                                </div>
                            </div>

                            {notificationError && (
                                <p className="border-b border-red-500/20 bg-red-500/[0.07] px-4 py-2 text-[10px] text-red-400">
                                    {notificationError}
                                </p>
                            )}

                            <div className="max-h-[340px] overflow-y-auto">
                                {notifications.length > 0 ? (
                                    notifications.map((notification) => {
                                        const NotificationIcon = notification.icon

                                        return (
                                            <div
                                                key={notification.id}
                                                className={`flex gap-3 border-b border-white/[0.045] px-4 py-3.5 transition-colors hover:bg-white/[0.035] ${!notification.read
                                                    ? 'bg-[#BEF050]/[0.025]'
                                                    : ''
                                                    }`}
                                            >
                                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#BEF050]/[0.09] text-[#BEF050]">
                                                    <NotificationIcon size={16} />
                                                </div>

                                                <div className="min-w-0 flex-1">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <p className="text-xs font-semibold text-[#F0F2F4]">
                                                            {notification.title}
                                                        </p>

                                                        {!notification.read && (
                                                            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#BEF050]" />
                                                        )}
                                                    </div>

                                                    <p className="mt-1 text-[11px] leading-relaxed text-[#858990]">
                                                        {notification.description}
                                                    </p>

                                                    <p className="mt-2 text-[10px] text-[#626771]">
                                                        {notification.time}
                                                    </p>
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        deleteNotification(
                                                            notification.id
                                                        )
                                                    }
                                                    disabled={
                                                        deletingNotificationId ===
                                                        notification.id
                                                    }
                                                    aria-label={`Delete ${notification.title}`}
                                                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#777C85] transition-colors hover:bg-red-500/10 hover:text-red-400 disabled:opacity-40"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        )
                                    })
                                ) : (
                                    <div className="px-4 py-10 text-center">
                                        <Bell size={22} className="mx-auto text-[#555B64]" />
                                        <p className="mt-3 text-xs text-[#858990]">
                                            You're all caught up.
                                        </p>
                                    </div>
                                )}
                            </div>

                            <div className="border-t border-white/[0.07] px-4 py-3">
                                <p className="text-center text-[10px] text-[#686E77]">
                                    Recent workspace notifications
                                </p>
                            </div>
                        </div>
                    )}
                </div>

                {/* Calendar */}
                <button
                    type="button"
                    aria-label="Calendar"
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-[#9297A0] transition-colors hover:bg-white/[0.06] hover:text-[#BEF050]"
                >
                    <CalendarDays size={19} />
                </button>

                {/* Employee Profile */}
                <div
                    className="relative ml-1"
                    onMouseEnter={() => setProfileOpen(true)}
                    onMouseLeave={() => setProfileOpen(false)}
                >
                    <button
                        type="button"
                        onClick={() => setProfileOpen((open) => !open)}
                        aria-label="Employee profile"
                        className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-white/[0.12] bg-[#171A20] text-[#9297A0] transition-colors hover:border-[#BEF050]/50"
                    >
                        {avatarUrl ? (
                            <img
                                src={avatarUrl}
                                alt="Employee profile"
                                className="h-full w-full object-cover"
                                onError={() => setAvatarUrl('')}
                            />
                        ) : (
                            <UserRound size={19} />
                        )}
                    </button>

                    {profileOpen && (
                        <div className="absolute right-0 top-full z-50 mt-2 w-[245px] rounded-xl border border-white/[0.09] bg-[#15181E] p-4 shadow-[0_15px_60px_rgba(0,0,0,0.5)]">
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#BEF050]/10 text-[#BEF050]">
                                    {avatarUrl ? (
                                        <img
                                            src={avatarUrl}
                                            alt="Employee profile"
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <UserRound size={20} />
                                    )}
                                </div>

                                <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-[#F0F2F4]">
                                        {employee?.full_name || 'Loading...'}
                                    </p>
                                    <p className="mt-0.5 text-[10px] text-[#858990]">
                                        Employee Profile
                                    </p>
                                </div>
                            </div>

                            <div className="my-4 border-t border-white/[0.07]" />

                            <div className="space-y-3">
                                <div>
                                    <p className="text-[10px] text-[#777C85]">
                                        Employee ID
                                    </p>
                                    <p className="mt-1 text-xs font-medium text-[#F0F2F4]">
                                        {employee?.employee_id || '—'}
                                    </p>
                                </div>

                                <div>
                                    <p className="text-[10px] text-[#777C85]">
                                        Account Status
                                    </p>
                                    <p className="mt-1 flex items-center gap-2 text-xs font-medium text-[#BEF050]">
                                        <span className="h-1.5 w-1.5 rounded-full bg-[#BEF050]" />
                                        {employee?.status || '—'}
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </header>
    )
}

export default Topbar
