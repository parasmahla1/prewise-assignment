"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { User } from "@/domain/user";
import { USER_STORAGE_KEY, fetchUsers } from "@/lib/api";

interface CurrentUserContextValue {
  user: User | null;
  users: User[];
  loading: boolean;
  selectUser: (id: string) => void;
}

const CurrentUserContext = createContext<CurrentUserContextValue | null>(null);

export function CurrentUserProvider({ children }: { children: React.ReactNode }) {
  const [users, setUsers] = useState<User[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    fetchUsers()
      .then((list) => {
        if (cancelled) return;
        setUsers(list);
        const stored = window.localStorage.getItem(USER_STORAGE_KEY);
        const initial = list.find((candidate) => candidate.id === stored) ?? list[0];
        if (initial) {
          setUserId(initial.id);
          window.localStorage.setItem(USER_STORAGE_KEY, initial.id);
        }
      })
      .catch(() => {
        if (!cancelled) setUsers([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const selectUser = useCallback((id: string) => {
    setUserId(id);
    window.localStorage.setItem(USER_STORAGE_KEY, id);
  }, []);

  const value = useMemo<CurrentUserContextValue>(
    () => ({
      user: users.find((candidate) => candidate.id === userId) ?? null,
      users,
      loading,
      selectUser,
    }),
    [users, userId, loading, selectUser],
  );

  return <CurrentUserContext.Provider value={value}>{children}</CurrentUserContext.Provider>;
}

export function useCurrentUser(): CurrentUserContextValue {
  const context = useContext(CurrentUserContext);
  if (!context) {
    throw new Error("useCurrentUser must be used inside CurrentUserProvider.");
  }
  return context;
}
