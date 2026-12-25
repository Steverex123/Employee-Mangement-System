import type { LucideIcon } from 'lucide-react'

type TableActionButtonProps = {
    label: string
    icon: LucideIcon
    onClick?: () => void
    disabled?: boolean
    danger?: boolean
}

const TableActionButton = ({
    label,
    icon: Icon,
    onClick,
    disabled = false,
    danger = false,
}: TableActionButtonProps) => (
    <div className="group relative inline-flex">
        <button
            type="button"
            onClick={onClick}
            aria-label={label}
            disabled={disabled}
            className={`flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.06] transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                danger
                    ? 'text-red-400 hover:bg-red-500/10'
                    : 'text-[#9297A0] hover:bg-white/[0.06] hover:text-[#BEF050]'
            }`}
        >
            <Icon size={15} />
        </button>

        <span className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 -translate-x-1/2 whitespace-nowrap rounded-md border border-white/10 bg-[#202329] px-2.5 py-1.5 text-[10px] text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
            {label}
        </span>
    </div>
)

export default TableActionButton