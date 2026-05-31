import { useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useTaskStore } from '../stores/taskStore';
import { useAuthStore } from '../stores/authStore';
import { Task, TaskStatus, TaskPriority } from '../types';

type CreateTaskInput = Omit<Task, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'completed_at'>;
type UpdateTaskInput = Partial<Omit<Task, 'id' | 'user_id' | 'created_at'>>;

export const useTasks = () => {
  const { tasks, isLoading, setTasks, addTask, updateTask, removeTask, setLoading } =
    useTaskStore();
  const { user } = useAuthStore();

  const fetchTasks = useCallback(async (): Promise<void> => {
    if (!user) return;
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', user.id)
        .neq('status', 'cancelled')
        .order('due_date', { ascending: true, nullsFirst: false });
      if (error) throw error;
      setTasks(data as Task[]);
    } catch (err) {
      console.error('タスク取得エラー:', err instanceof Error ? err.message : err);
    } finally {
      setLoading(false);
    }
  }, [user, setTasks, setLoading]);

  const createTask = useCallback(async (input: CreateTaskInput): Promise<Task> => {
    if (!user) throw new Error('ログインが必要です');
    const { data, error } = await supabase
      .from('tasks')
      .insert({ ...input, user_id: user.id })
      .select()
      .single();
    if (error) throw new Error(error.message);
    const created = data as Task;
    addTask(created);
    return created;
  }, [user, addTask]);

  const toggleDone = useCallback(async (task: Task): Promise<void> => {
    if (!user) throw new Error('認証が必要です');
    const isDone = task.status !== 'done';
    const patch: UpdateTaskInput = {
      status: isDone ? 'done' : 'todo',
      completed_at: isDone ? new Date().toISOString() : null,
    };
    const { data, error } = await supabase
      .from('tasks')
      .update(patch)
      .eq('id', task.id)
      .eq('user_id', user.id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    updateTask(data as Task);
  }, [user, updateTask]);

  const editTask = useCallback(async (id: string, input: UpdateTaskInput): Promise<Task> => {
    if (!user) throw new Error('認証が必要です');
    const { data, error } = await supabase
      .from('tasks')
      .update(input)
      .eq('id', id)
      .eq('user_id', user.id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    const updated = data as Task;
    updateTask(updated);
    return updated;
  }, [user, updateTask]);

  const deleteTask = useCallback(async (id: string): Promise<void> => {
    if (!user) throw new Error('認証が必要です');
    const { error } = await supabase
      .from('tasks')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);
    if (error) throw new Error(error.message);
    removeTask(id);
  }, [user, removeTask]);

  return { tasks, isLoading, fetchTasks, createTask, toggleDone, editTask, deleteTask };
};
