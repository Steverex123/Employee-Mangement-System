
import type { LucideIcon } from 'lucide-react'

type KPICardProps = {
    title: string
    value: number
    description: string
    icon: LucideIcon
    color: string
}

const KPICard = ({
    title,
    value,
    description,
    icon: Icon,
    color,
}: KPICardProps) => {
    return (
        <div className="min-w-0 rounded-xl border border-white/[0.07] bg-[#121419] p-3 transition-colors duration-200 hover:border-white/[0.14] sm:p-4">
            <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-[#9297A0]">
                    {title}
                </p>

                <div
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                    style={{
                        backgroundColor: `${color}15`,
                        color,
                    }}
                >
                    <Icon size={16} />
                </div>
            </div>

            <p className="mt-1 text-2xl font-semibold leading-tight tracking-tight text-[#F0F2F4]">
                {value.toString().padStart(2, '0')}
            </p>

            <p className="mt-1 text-[11px] leading-snug text-[#777D86]">
                {description}
            </p>
        </div>
    )
}

export default KPICard