import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { phase5Service } from '../services/phase5Service';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const toast = useToast();
  const [socket, setSocket] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchNotifications = useCallback(async () => {
    if (!isAuthenticated) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    try {
      const res = await phase5Service.getNotifications();
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch {
      // ignore
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  useEffect(() => {
    if (authLoading) return;

    const apiUrl = import.meta.env.VITE_API_URL;
    if (!apiUrl) {
      throw new Error('VITE_API_URL is not defined in environment variables');
    }
    const socketUrl = apiUrl.replace(/\/api\/?$/, '');
    const token = localStorage.getItem('eventora_token');

    let activeSocket = null;
    const timer = setTimeout(() => {
      activeSocket = io(socketUrl, {
        auth: { token: token || '' },
      });

      activeSocket.on('notification:new', (notif) => {
        if (notif) {
          setNotifications((prev) => [notif, ...prev]);
          setUnreadCount((c) => c + 1);
          toast.info(`${notif.title}: ${notif.message}`);
        }
      });

      setSocket(activeSocket);
    }, 50);

    return () => {
      clearTimeout(timer);
      if (activeSocket) {
        activeSocket.disconnect();
      }
    };
  }, [authLoading, isAuthenticated, toast]);

  const markAsRead = async (id) => {
    await phase5Service.markNotificationRead(id);
    setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
  };

  const markAllAsRead = async () => {
    await phase5Service.markAllNotificationsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  return (
    <SocketContext.Provider
      value={{
        socket,
        notifications,
        unreadCount,
        markAsRead,
        markAllAsRead,
        refreshNotifications: fetchNotifications,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used within SocketProvider');
  return ctx;
};
