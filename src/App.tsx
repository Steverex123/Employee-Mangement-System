
import { useEffect, useState } from 'react'
import Login from './pages/auth/Login'
import DashboardLayout from './components/layouts/DashboardLayout'
import CustomCursor from './components/common/CustomCursor'
import CustomScrollbar from './components/common/CustomScrollbar'
import { supabase } from './lib/supabaseClient'

type Role = 'Admin' | 'Employee'

const App = () => {
    const [loading, setLoading] = useState(true)
    const [authorizedRole, setAuthorizedRole] = useState<Role | null>(null)

    const pathname = window.location.pathname

    useEffect(() => {
        if (pathname !== '/admin' && pathname !== '/employee') {
            setLoading(false)
            return
        }

        let mounted = true

        // Keep the rest of your existing code here

        const checkAccess = async () => {
            const {
                data: { session },
            } = await supabase.auth.getSession()

            if (!session) {
                window.location.href = '/login'
                return
            }

            const { data: employee, error } = await supabase
                .from('employees')
                .select('role')
                .eq('id', session.user.id)
                .single()

            if (error || !employee) {
                await supabase.auth.signOut()
                window.location.href = '/login'
                return
            }

            const role = employee.role as Role

            if (role !== 'Admin' && role !== 'Employee') {
                await supabase.auth.signOut()
                window.location.href = '/login'
                return
            }

            if (pathname === '/admin' && role !== 'Admin') {
                window.location.href = '/employee'
                return
            }

            if (pathname === '/employee' && role !== 'Employee') {
                window.location.href = '/admin'
                return
            }

            if (mounted) {
                setAuthorizedRole(role)
                setLoading(false)
            }
        }

        checkAccess()

        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((event) => {
            if (event === 'SIGNED_OUT') {
                window.location.href = '/login'
            }
        })

        return () => {
            mounted = false
            subscription.unsubscribe()
        }
    }, [pathname])

    const isProtectedRoute =
        pathname === '/admin' || pathname === '/employee'

    return (
        <>
            {!isProtectedRoute ? (
                <Login />
            ) : loading ? (
                <div className="flex min-h-screen items-center justify-center bg-[#0C0D10] text-[#BEF050]">
                    Loading dashboard...
                </div>
            ) : authorizedRole ? (
                <DashboardLayout role={authorizedRole} />
            ) : null}

            <CustomCursor />
            <CustomScrollbar />
        </>
    )
}

export default App
