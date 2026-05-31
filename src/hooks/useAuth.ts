import { useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../stores/authStore';

export const useAuth = () => {
  const { session, user, isLoading, setSession, setLoading } = useAuthStore();

  useEffect(() => {
    let mounted = true;

    const initSession = async () => {
      const { data: { session: initialSession }, error } = await supabase.auth.getSession();
      if (!mounted) return;
      if (error) {
        console.error('セッション取得エラー:', error.message);
        setSession(null);
      } else {
        setSession(initialSession);
      }
      setLoading(false);
    };

    void initSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, updatedSession) => {
      setSession(updatedSession);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [setSession, setLoading]);

  const signOut = async (): Promise<void> => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch (err) {
      console.error('サインアウトエラー:', err instanceof Error ? err.message : 'unknown');
      throw err;
    }
  };

  return { session, user, isLoading, signOut };
};
