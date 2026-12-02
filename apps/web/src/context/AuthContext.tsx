import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { apiFetch, User } from '../lib/api';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  unreadNotifications: number;
  unreadChat: number;
  socket: Socket | null;
  refreshMe: () => Promise<User | null>;
  setUser: (u: User | null) => void;
  logout: () => Promise<void>;
  setUnreadNotifications: React.Dispatch<React.SetStateAction<number>>;
  setUnreadChat: React.Dispatch<React.SetStateAction<number>>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadChat, setUnreadChat] = useState(0);
  const [socket, setSocket] = useState<Socket | null>(null);

  const refreshMe = useCallback(async () => {
    try {
      const data = await apiFetch<{
        user: User;
        unreadNotifications: number;
        unreadChat: number;
      }>('/api/auth/me');
      setUser(data.user);
      setUnreadNotifications(data.unreadNotifications || 0);
      setUnreadChat(data.unreadChat || 0);
      return data.user;
    } catch {
      setUser(null);
      setUnreadNotifications(0);
      setUnreadChat(0);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  useEffect(() => {
    if (!user) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
      }
      return;
    }

    const s = io('/', {
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });

    s.on('notification:new', () => {
      setUnreadNotifications((c) => c + 1);
    });

    s.on('chat:unread', () => {
      setUnreadChat((c) => c + 1);
    });

    setSocket(s);
    return () => {
      s.disconnect();
    };
  }, [user?.id]);

  const logout = useCallback(async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } finally {
      if (socket) {
        socket.disconnect();
        setSocket(null);
      }
      setUser(null);
      setUnreadNotifications(0);
      setUnreadChat(0);
    }
  }, [socket]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        unreadNotifications,
        unreadChat,
        socket,
        refreshMe,
        setUser,
        logout,
        setUnreadNotifications,
        setUnreadChat,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
