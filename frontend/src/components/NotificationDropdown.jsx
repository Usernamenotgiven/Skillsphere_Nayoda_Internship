import React, { useState, useEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Bell, Check, Loader2, CheckSquare } from 'lucide-react';

export default function NotificationDropdown({ socket }) {
  const { token } = useSelector((state) => state.auth);
  const [isOpen, setIsOpen] = useState(false);
  const queryClient = useQueryClient();
  const dropdownRef = useRef(null);

  // 1. Fetch user notifications
  const { data: notifications, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const response = await fetch('/api/notifications', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch notifications');
      const result = await response.json();
      return result.notifications;
    },
    enabled: !!token,
  });

  // 2. Mark notification as read mutation
  const readMutation = useMutation({
    mutationFn: async (notificationId) => {
      const response = await fetch(`/api/notifications/${notificationId}/read`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  // Real-time socket notification listener
  useEffect(() => {
    if (!socket) return;

    const handleNewNotification = (notification) => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    };

    socket.on('new_notification', handleNewNotification);

    return () => {
      socket.off('new_notification', handleNewNotification);
    };
  }, [socket, queryClient]);

  // Click outside listener to close dropdown
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const unreadCount = notifications ? notifications.filter((n) => !n.isRead).length : 0;

  const handleNotificationClick = (n) => {
    if (!n.isRead) {
      readMutation.mutate(n._id);
    }
    setIsOpen(false);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button 
        onClick={() => setIsOpen(!isOpen)} 
        className="relative p-2 rounded-lg bg-slate-800/50 hover:bg-slate-800 border border-slate-700/50 transition-colors flex items-center justify-center focus:outline-none"
      >
        <Bell className="h-4 w-4 text-slate-300" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2.5 w-80 bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden z-50">
          <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between bg-slate-950/20">
            <span className="text-xs font-bold text-slate-200">Alerts & Notifications</span>
            {unreadCount > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-violet-600/20 text-violet-400 text-[10px] font-bold">
                {unreadCount} unread
              </span>
            )}
          </div>

          <div className="max-h-72 overflow-y-auto divide-y divide-slate-800">
            {isLoading ? (
              <div className="flex justify-center py-6">
                <Loader2 className="h-4 w-4 text-violet-500 animate-spin" />
              </div>
            ) : !notifications || notifications.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-500">
                You have no notifications.
              </div>
            ) : (
              notifications.map((n) => (
                <div 
                  key={n._id}
                  onClick={() => handleNotificationClick(n)}
                  className={`p-3.5 transition-colors cursor-pointer flex gap-3 ${
                    n.isRead ? 'bg-transparent' : 'bg-violet-600/5 hover:bg-violet-600/10'
                  }`}
                >
                  <div className="flex-grow min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className={`text-xs font-semibold ${n.isRead ? 'text-slate-300' : 'text-white'}`}>{n.title}</p>
                      {!n.isRead && (
                        <span className="h-1.5 w-1.5 rounded-full bg-violet-400 shrink-0 mt-1" />
                      )}
                    </div>
                    <p className="text-[10px] text-slate-450 mt-1 leading-relaxed">{n.body}</p>
                    <span className="text-[8px] text-slate-650 mt-1 block">
                      {new Date(n.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
