import { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, ChevronDown, ChevronUp, Search, ArrowUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Skeleton, EmptyState } from './Card';
import { Input } from './Input';

export function DataTable({
  columns,
  data = [],
  loading = false,
  searchable = false,
  searchPlaceholder = 'Search...',
  pageSize: initialPageSize = 25,
  emptyTitle = 'Nothing here yet',
  emptyDescription = 'Once data is available it will appear in this table.',
  onRowClick,
  rowKey = 'id',
}) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [sort, setSort] = useState({ key: null, dir: 'asc' });

  const filtered = useMemo(() => {
    if (!search) return data;
    const q = search.toLowerCase();
    return data.filter((row) =>
      columns.some((c) => {
        const v = typeof c.accessor === 'function' ? c.accessor(row) : row[c.accessor];
        return String(v ?? '').toLowerCase().includes(q);
      })
    );
  }, [search, data, columns]);

  const sorted = useMemo(() => {
    if (!sort.key) return filtered;
    const col = columns.find((c) => c.accessor === sort.key);
    if (!col) return filtered;
    const arr = [...filtered].sort((a, b) => {
      const va = typeof col.accessor === 'function' ? col.accessor(a) : a[col.accessor];
      const vb = typeof col.accessor === 'function' ? col.accessor(b) : b[col.accessor];
      if (va === vb) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;
      return va > vb ? 1 : -1;
    });
    return sort.dir === 'asc' ? arr : arr.reverse();
  }, [filtered, sort, columns]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const slice = sorted.slice((safePage - 1) * pageSize, safePage * pageSize);

  const onSort = (key) => {
    if (!key) return;
    setSort((s) => {
      if (s.key === key) return { key, dir: s.dir === 'asc' ? 'desc' : 'asc' };
      return { key, dir: 'asc' };
    });
  };

  return (
    <div className="space-y-4">
      {searchable && (
        <Input
          leftIcon={<Search size={16} />}
          placeholder={searchPlaceholder}
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
        />
      )}
      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-parchment-100 dark:bg-ink-700/50 border-b border-ink-100 dark:border-ink-700">
              <tr>
                {columns.map((c, idx) => (
                  <th
                    key={idx}
                    className={cn(
                      'px-4 py-3 text-left font-medium text-ink-600 dark:text-parchment-200 whitespace-nowrap',
                      'text-[11px] uppercase tracking-eyebrow',
                      c.sortable && 'cursor-pointer select-none hover:text-ink-900 dark:hover:text-parchment-50',
                      c.className
                    )}
                    onClick={() => c.sortable && onSort(c.accessor)}
                  >
                    <span className="inline-flex items-center gap-1">
                      {c.header}
                      {c.sortable && sort.key === c.accessor && (
                        sort.dir === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />
                      )}
                      {c.sortable && sort.key !== c.accessor && <ArrowUpDown size={11} className="opacity-30" />}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="border-t border-ink-50 dark:border-ink-700/50">
                    {columns.map((_, j) => (
                      <td key={j} className="px-4 py-3.5">
                        <Skeleton className="h-4 w-full" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : slice.length === 0 ? (
                <tr><td colSpan={columns.length}>
                  <EmptyState title={emptyTitle} description={emptyDescription} />
                </td></tr>
              ) : (
                slice.map((row, i) => (
                  <tr
                    key={row[rowKey] ?? i}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={cn(
                      'border-t border-ink-50 dark:border-ink-700/50 transition-colors',
                      onRowClick && 'cursor-pointer hover:bg-parchment-50 dark:hover:bg-ink-700/30'
                    )}
                  >
                    {columns.map((c, j) => {
                      const v = typeof c.accessor === 'function' ? c.accessor(row) : row[c.accessor];
                      return (
                        <td key={j} className={cn('px-4 py-3.5 align-middle', c.cellClassName)}>
                          {c.render ? c.render(row, v) : v ?? '—'}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!loading && sorted.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-ink-100 dark:border-ink-700 bg-parchment-50 dark:bg-ink-800/50">
            <p className="text-xs text-ink-500 dark:text-ink-300">
              Showing <span className="tabular text-ink-700 dark:text-parchment-100">
                {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, sorted.length)}
              </span> of <span className="tabular text-ink-700 dark:text-parchment-100">{sorted.length}</span>
            </p>
            <div className="flex items-center gap-3">
              <select
                value={pageSize}
                onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
                className="bg-transparent text-xs border-0 focus:outline-none focus:ring-0 text-ink-600 dark:text-parchment-200"
              >
                {[10, 25, 50, 100].map(n => <option key={n} value={n}>{n} per page</option>)}
              </select>
              <div className="flex items-center gap-1">
                <button
                  className="p-1.5 rounded-md hover:bg-parchment-200 dark:hover:bg-ink-700 disabled:opacity-30"
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={safePage === 1}
                  aria-label="Previous page"
                >
                  <ChevronLeft size={16} />
                </button>
                <span className="text-xs tabular px-2 text-ink-600 dark:text-parchment-200">{safePage} / {totalPages}</span>
                <button
                  className="p-1.5 rounded-md hover:bg-parchment-200 dark:hover:bg-ink-700 disabled:opacity-30"
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={safePage === totalPages}
                  aria-label="Next page"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function Tabs({ tabs, value, onChange, className }) {
  return (
    <div className={cn('border-b border-ink-100 dark:border-ink-700', className)}>
      <div className="flex gap-1 overflow-x-auto scrollbar-hide">
        {tabs.map((t) => (
          <button
            key={t.value}
            onClick={() => onChange(t.value)}
            className={cn(
              'relative px-4 py-3 text-sm font-medium whitespace-nowrap',
              'transition-colors',
              value === t.value
                ? 'text-ink-900 dark:text-parchment-50'
                : 'text-ink-400 hover:text-ink-700 dark:hover:text-parchment-200'
            )}
          >
            <span className="inline-flex items-center gap-2">
              {t.icon}
              {t.label}
              {t.count !== undefined && (
                <span className={cn(
                  'inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[10px] tabular',
                  value === t.value
                    ? 'bg-ink-900 text-parchment-50 dark:bg-gold-400 dark:text-ink-900'
                    : 'bg-parchment-200 text-ink-600 dark:bg-ink-700 dark:text-parchment-200'
                )}>
                  {t.count}
                </span>
              )}
            </span>
            {value === t.value && (
              <span className="absolute bottom-[-1px] left-3 right-3 h-[2px] bg-gold-400 rounded-full" />
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Avatar({ name = '', size = 'md', src, className }) {
  const sizeMap = { xs: 'h-6 w-6 text-[10px]', sm: 'h-8 w-8 text-xs', md: 'h-10 w-10 text-sm', lg: 'h-12 w-12 text-base', xl: 'h-16 w-16 text-lg' };
  const initials = name
    .split(' ')
    .filter(Boolean)
    .map(s => s[0]?.toUpperCase())
    .slice(0, 2)
    .join('');
  if (src) {
    return <img src={src} alt={name} className={cn('rounded-full object-cover', sizeMap[size], className)} />;
  }
  return (
    <div className={cn(
      'rounded-full flex items-center justify-center font-semibold tabular shrink-0',
      'bg-gradient-to-br from-gold-300 to-gold-500 text-ink-900',
      sizeMap[size],
      className
    )}>
      {initials || '·'}
    </div>
  );
}
