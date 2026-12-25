
import KPICard from '../common/KPICard'
import type { LucideIcon } from 'lucide-react'

export type KPIItem = {
    title: string
    value: number
    description: string
    icon: LucideIcon
    color: string
}

type KPIGridProps = {
    items: KPIItem[]
}

const KPIGrid = ({ items }: KPIGridProps) => {
    return (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {items.map((item) => (
                <KPICard
                    key={item.title}
                    {...item}
                />
            ))}
        </div>
    )
}

export default KPIGrid
