import { useEffect, useRef, useState } from 'react';
import { Bell, Check } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { cn, timeAgo } from '@/lib/utils';
import api from '@/lib/api';

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const { data } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api.get('/notifications').then((r) => r.data.data),
    refetchInterval: 60000,
  });

  const items = data?.notifications || [];
  const unread = data?.unreadCount || 0;

  const markRead = useMutation({
    mutationFn: (id) => api.patch(`/notifications/${id}/read`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markAllRead = useMutation({
    mutationFn: () => api.patch('/notifications/read-all'),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const onItemClick = (n, e) => {
    // Mark as read regardless of whether there's a destination
    if (!n.isRead) markRead.mutate(n.id);
    setOpen(false);
    // Navigate ourselves so we keep control
    if (n.link) {
      e?.preventDefault();
      navigate(n.link);
    }
  };

  useEffect(() => {
    const onClick = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  return (
    <div ref={wrapperRef} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative p-2.5 rounded-md hover:bg-parchment-200 dark:hover:bg-ink-800 transition-colors"
        aria-label="Notifications"
      >
        <Bell size={18} className="text-ink-700 dark:text-parchment-200" />
        {unread > 0 && (
          <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-gold-400 text-ink-900 text-[10px] font-bold flex items-center justify-center tabular animate-pulse-soft">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className={cn(
          'absolute right-0 mt-2 w-[360px] max-w-[calc(100vw-2rem)] z-50',
          'bg-white dark:bg-ink-800 rounded-xl border border-ink-100 dark:border-ink-700 shadow-card-hover',
          'animate-slide-down'
        )}>
          <div className="flex items-center justify-between px-4 py-3 border-b border-ink-100 dark:border-ink-700">
            <h3 className="font-display text-base text-ink-900 dark:text-parchment-50">Notifications</h3>
            {unread > 0 && (
              <button
                onClick={() => markAllRead.mutate()}
                className="text-xs text-gold-500 hover:text-gold-600 inline-flex items-center gap-1"
              >
                <Check size={12} /> Mark all read
              </button>
            )}
          </div>
          <div className="max-h-[420px] overflow-y-auto">
            {items.length === 0 ? (
              <p className="text-sm text-ink-400 text-center py-10 px-4">You're all caught up.</p>
            ) : (
              items.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={(e) => onItemClick(n, e)}
                  className={cn(
                    'block w-full text-left px-4 py-3 border-b border-ink-50 dark:border-ink-700/50 last:border-0',
                    'hover:bg-parchment-50 dark:hover:bg-ink-700/30 transition-colors'
                  )}
                >
                  <div className="flex items-start gap-3">
                    <span className={cn(
                      'mt-1.5 h-1.5 w-1.5 rounded-full shrink-0',
                      n.isRead ? 'bg-transparent' : 'bg-gold-400'
                    )} />
                    <div className="flex-1 min-w-0">
                      <p className={cn(
                        'text-sm text-ink-900 dark:text-parchment-50',
                        n.isRead ? 'font-normal' : 'font-medium'
                      )}>
                        {n.title}
                      </p>
                      {n.body && <p className="text-xs text-ink-500 dark:text-ink-300 line-clamp-2 mt-0.5">{n.body}</p>}
                      <p className="text-[11px] text-ink-400 mt-1.5">{timeAgo(n.createdAt)}</p>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
