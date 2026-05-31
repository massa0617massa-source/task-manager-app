import { useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../stores/authStore';
import { Schedule } from '../types';

export const useSchedules = () => {
  const { user } = useAuthStore();

  const fetchSchedules = useCallback(async (): Promise<Schedule[]> => {
    if (!user) return [];
    const { data, error } = await supabase
      .from('schedules')
      .select('*')
      .eq('user_id', user.id)
      .order('start_at', { ascending: true });
    if (error) throw new Error(error.message);
    return data as Schedule[];
  }, [user]);

  return { fetchSchedules };
};
