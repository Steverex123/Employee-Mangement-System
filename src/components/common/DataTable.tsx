import { useMemo, useState, type ReactNode } from 'react'
import {
    Search,
    ArrowUpDown,
    Inbox,
} from 'lucide-react'

export type TableColumn<T> = {
    key: string
    label: string
    render: (item: T) => ReactNode
    sortValue?: (item: T) => string | number
    align?: 'left' | 'center' | 'right'
}

export type TableFilter<T> = {
    label: string
    options: { label: string; value: string }[]
    matches: (item: T, value: string) => boolean
}

type DataTableProps<T> = {
    title: string
    data: T[]
    columns: TableColumn<T>[]
    getRowKey: (item: T) => string
    searchText: (item: T) => string
    searchPlaceholder?: string
    filters?: TableFilter<T>[]
    emptyTitle?: string
    emptyDescription?: string
    minWidth?: string
}

const DataTable = <T,>({
    title,
    data,
    columns,
    getRowKey,
    searchText,
    searchPlaceholder = 'Search...',
    filters = [],
    emptyTitle = 'No records found',
    emptyDescription = 'Records will appear here.',
    minWidth = '850px',
}: DataTableProps<T>) => {
    const [search, setSearch] = useState('')
    const [filterValues, setFilterValues] = useState<Record<string, string>>({})
    const [sortKey, setSortKey] = useState('')
    const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')

    const filteredData = useMemo(() => {
        const result = data.filter((item) => {
            const matchesSearch = searchText(item)
                .toLowerCase()
                .includes(search.trim().toLowerCase())

            const matchesFilters = filters.every((filter) => {
                const value = filterValues[filter.label] ?? 'All'

                return value === 'All' || filter.matches(item, value)
            })

            return matchesSearch && matchesFilters
        })

        const sortColumn = columns.find((column) => column.key === sortKey)

        if (sortColumn?.sortValue) {
            const getValue = sortColumn.sortValue

            result.sort((a, b) => {
                const first = getValue(a)
                const second = getValue(b)

                const difference =
                    typeof first === 'number' && typeof second === 'number'
                        ? first - second
                        : String(first).localeCompare(String(second))

                return sortDirection === 'asc' ? difference : -difference
            })
        }

        return result
    }, [data, search, filterValues, filters, columns, searchText, sortKey, sortDirection])

    const handleSort = (key: string) => {
        if (sortKey === key) {
            setSortDirection((current) => current === 'asc' ? 'desc' : 'asc')
        } else {
            setSortKey(key)
            setSortDirection('asc')
        }
    }

    return (
        <section className="overflow-hidden rounded-xl border border-white/[0.07] bg-[#121419]">

            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] p-4 sm:p-5">
                <div>
                    <h3 className="text-sm font-semibold text-[#F0F2F4]">
                        {title}
                    </h3>

                    <p className="mt-1 text-xs text-[#777D86]">
                        {filteredData.length} records found
                    </p>
                </div>

                <span className="rounded-md border border-white/[0.07] bg-white/[0.03] px-2.5 py-1.5 text-[11px] text-[#A1A5AD]">
                    {data.length} Total
                </span>
            </div>

            {/* Search and Filters */}
            <div className="flex flex-col gap-3 border-b border-white/[0.06] p-4 sm:flex-row sm:flex-wrap sm:items-center">
                <div className="relative min-w-0 flex-1 sm:min-w-[200px]">
                    <Search
                        size={15}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-[#777D86]"
                    />

                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder={searchPlaceholder}
                        className="h-9 w-full rounded-lg border border-white/[0.07] bg-[#0C0D10] pl-9 pr-3 text-xs text-[#F0F2F4] outline-none placeholder:text-[#626873] focus:border-[#BEF050]/40"
                    />
                </div>

                {filters.map((filter) => (
                    <select
                        key={filter.label}
                        value={filterValues[filter.label] ?? 'All'}
                        onChange={(e) =>
                            setFilterValues((current) => ({
                                ...current,
                                [filter.label]: e.target.value,
                            }))
                        }
                        className="h-9 rounded-lg border border-white/[0.07] bg-[#0C0D10] px-3 text-xs text-[#A1A5AD] outline-none focus:border-[#BEF050]/40"
                    >
                        <option value="All">All {filter.label}</option>

                        {filter.options.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                ))}
            </div>

            {/* Table */}
            <div className="w-full overflow-x-auto">
                <table
                    className="w-full text-left"
                    style={{ minWidth }}
                >
                    <thead>
                        <tr className="border-b border-white/[0.06] bg-white/[0.015]">
                            {columns.map((column) => (
                                <th
                                    key={column.key}
                                    className={`px-5 py-3 text-[10px] font-medium uppercase tracking-wider text-[#777D86] ${
                                        column.align === 'center'
                                            ? 'text-center'
                                            : column.align === 'right'
                                                ? 'text-right'
                                                : 'text-left'
                                    }`}
                                >
                                    {column.sortValue ? (
                                        <button
                                            type="button"
                                            onClick={() => handleSort(column.key)}
                                            className="inline-flex items-center gap-2 hover:text-[#BEF050]"
                                        >
                                            {column.label}
                                            <ArrowUpDown
                                                size={12}
                                                className={sortKey === column.key ? 'text-[#BEF050]' : ''}
                                            />
                                        </button>
                                    ) : (
                                        column.label
                                    )}
                                </th>
                            ))}
                        </tr>
                    </thead>

                    <tbody>
                        {filteredData.map((item) => (
                            <tr
                                key={getRowKey(item)}
                                className="border-b border-white/[0.04] transition-colors hover:bg-white/[0.02]"
                            >
                                {columns.map((column) => (
                                    <td
                                        key={column.key}
                                        className={`px-5 py-4 text-xs text-[#A1A5AD] ${
                                            column.align === 'center'
                                                ? 'text-center'
                                                : column.align === 'right'
                                                    ? 'text-right'
                                                    : 'text-left'
                                        }`}
                                    >
                                        {column.render(item)}
                                    </td>
                                ))}
                            </tr>
                        ))}

                        {filteredData.length === 0 && (
                            <tr>
                                <td colSpan={columns.length} className="px-5 py-12">
                                    <div className="flex flex-col items-center justify-center gap-2 text-center">
                                        <div className="rounded-xl bg-white/[0.04] p-3">
                                            <Inbox size={21} className="text-[#626873]" />
                                        </div>

                                        <p className="text-sm font-medium text-[#A1A5AD]">
                                            {emptyTitle}
                                        </p>

                                        <p className="text-xs text-[#626873]">
                                            {emptyDescription}
                                        </p>
                                    </div>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] px-4 py-3 sm:px-5">
                <p className="text-[11px] text-[#777D86]">
                    Showing {filteredData.length} of {data.length} records
                </p>

                {sortKey && (
                    <p className="text-[11px] text-[#777D86]">
                        Sorted by {columns.find((col) => col.key === sortKey)?.label}
                        {' '}({sortDirection === 'asc' ? 'Ascending' : 'Descending'})
                    </p>
                )}
            </div>
        </section>
    )
}

export default DataTable