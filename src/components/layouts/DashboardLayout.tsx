
import { useState, lazy, Suspense } from 'react'
import Sidebar from './Sidebar'
import Topbar from './Topbar'

const AdminOverview = lazy(() => import('../../pages/admin/Overview'))
const ActiveTasks = lazy(() => import('../../pages/admin/ActiveTasks'))
const PendingTasks = lazy(() => import('../../pages/admin/PendingTasks'))
const OverdueTasks = lazy(() => import('../../pages/admin/OverdueTasks'))
const CompletedTasks = lazy(() => import('../../pages/admin/CompletedTasks'))
const EmployeeProfiles = lazy(() => import('../../pages/admin/EmployeeProfiles'))
const EmployeeActivity = lazy(() => import('../../pages/admin/EmployeeActivity'))
const AICHAT = lazy(() => import('../common/AIChatWidget'))
const AIreport = lazy(() => import('../../pages/admin/IssueReports'))
const NewTask = lazy(() => import('../../pages/admin/CreateTask'))
const Mytask = lazy(() => import('../../pages/employee/MyTasks'))
const PendingTasksEmployee = lazy(() => import('../../pages/employee/MyPendingTasks'))
const EmpProfile = lazy(() => import('../../pages/employee/EmployeeProfile'))
const EmpOverview = lazy(() => import('../../pages/employee/empOverview'))


type DashboardLayoutProps = {
    role: 'Admin' | 'Employee'
    initialActiveTab?: string
    onNavigate?: (tab: string) => void
}

const PageLoader = () => (
    <div className="flex min-h-[300px] items-center justify-center text-sm text-[#BEF050]">
        Loading page...
    </div>
)

const DashboardLayout = ({
    role,
    initialActiveTab = 'Overview',
    onNavigate,
}: DashboardLayoutProps) => {
    const [collapsed, setCollapsed] = useState(false)
    const [activeTab, setActiveTab] = useState(initialActiveTab)

    const handleNavigate = (tab: string) => {
        setActiveTab(tab)
        onNavigate?.(tab)
    }

    const renderPage = () => {
        if (role === 'Admin') {
            switch (activeTab) {
                case 'Overview':
                    return <AdminOverview />

                case 'Active Tasks':
                    return <ActiveTasks />

                case 'Pending Tasks':
                    return <PendingTasks />

                case 'Completed Tasks':
                    return <CompletedTasks />

                case 'Overdue Tasks':
                    return <OverdueTasks />

                case 'Employee Profiles':
                    return <EmployeeProfiles />

                case 'Employee Activity':
                    return <EmployeeActivity />

                case 'MY Profile':
                    return <EmpProfile />

                case 'Issue Reports':
                    return <AIreport />

                case 'Create Tasks':
                    return <NewTask />

                default:
                    return (
                        <div className="rounded-xl border border-white/[0.07] bg-[#121419] p-8 text-center">
                            <h2 className="text-lg font-semibold text-[#F0F2F4]">
                                {activeTab}
                            </h2>
                            <p className="mt-2 text-sm text-[#858990]">
                                This page is not available yet.
                            </p>
                        </div>
                    )
            }
        }

        if (role === 'Employee') {
            switch (activeTab) {
                case 'My Tasks':
                    return <Mytask />

                case 'Completed Tasks':
                    return <CompletedTasks />

                case 'Pending Tasks':
                    return <PendingTasksEmployee />

                case 'View Profile':
                    return <EmpProfile />

                case 'Overview':
                    return <EmpOverview />

                default:
                    return (
                        <div className="rounded-xl border border-white/[0.07] bg-[#121419] p-8 text-center">
                            <h2 className="text-lg font-semibold text-[#F0F2F4]">
                                {activeTab}
                            </h2>
                            <p className="mt-2 text-sm text-[#858990]">
                                This page is not available yet.
                            </p>
                        </div>
                    )
            }
        }

        return (
            <div className="rounded-xl border border-white/[0.07] bg-[#121419] p-8 text-center">
                <h2 className="text-lg font-semibold text-[#F0F2F4]">
                    {activeTab}
                </h2>
                <p className="mt-2 text-sm text-[#858990]">
                    Employee pages will be added here.
                </p>
            </div>
        )
    }

    return (
        <div className="h-screen overflow-hidden bg-[#0C0D10] text-[#F0F2F4]">
            <Sidebar
                role={role}
                activeItem={activeTab}
                collapsed={collapsed}
                onNavigate={handleNavigate}
            />

            <div
                className={`flex h-full min-w-0 flex-col overflow-hidden transition-[margin] duration-300 ${collapsed ? 'ml-[76px]' : 'ml-[260px]'
                    }`}
            >
                <Topbar
                    activeTab={activeTab}
                    onToggleSidebar={() =>
                        setCollapsed(current => !current)
                    }
                />

                <main className="min-w-0 flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-6 lg:p-8">
                    <Suspense fallback={<PageLoader />}>
                        {renderPage()}
                    </Suspense>
                </main>
            </div>
            {role === 'Employee' && <AICHAT />}
        </div>
    )
}

export default DashboardLayout
