import { useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useProjectStore } from '../stores/projectStore';
import { useAuthStore } from '../stores/authStore';
import { Project, ProjectStatus } from '../types';

type CreateProjectInput = Omit<Project, 'id' | 'user_id' | 'created_at' | 'updated_at'>;
type UpdateProjectInput = Partial<Omit<Project, 'id' | 'user_id' | 'created_at' | 'updated_at'>>;

export const useProjects = () => {
  const { projects, isLoading, setProjects, addProject, updateProject, removeProject, setLoading } =
    useProjectStore();
  const { user } = useAuthStore();

  const fetchProjects = useCallback(async (): Promise<void> => {
    if (!user) return;
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false });
      if (error) throw error;
      setProjects(data as Project[]);
    } catch (err) {
      console.error('案件取得エラー:', err instanceof Error ? err.message : err);
    } finally {
      setLoading(false);
    }
  }, [user, setProjects, setLoading]);

  const fetchProject = useCallback(async (id: string): Promise<Project | null> => {
    if (!user) return null;
    try {
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .eq('id', id)
        .eq('user_id', user.id)
        .single();
      if (error) throw error;
      return data as Project;
    } catch (err) {
      console.error('案件取得エラー:', err instanceof Error ? err.message : err);
      return null;
    }
  }, [user]);

  const createProject = useCallback(async (input: CreateProjectInput): Promise<Project> => {
    if (!user) throw new Error('ログインが必要です');
    const { data, error } = await supabase
      .from('projects')
      .insert({ ...input, user_id: user.id })
      .select()
      .single();
    if (error) throw new Error(error.message);
    const created = data as Project;
    addProject(created);
    return created;
  }, [user, addProject]);

  const editProject = useCallback(async (id: string, input: UpdateProjectInput): Promise<Project> => {
    const { data, error } = await supabase
      .from('projects')
      .update(input)
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    const updated = data as Project;
    updateProject(updated);
    return updated;
  }, [updateProject]);

  const changeStatus = useCallback(async (id: string, status: ProjectStatus): Promise<void> => {
    await editProject(id, { status });
  }, [editProject]);

  const deleteProject = useCallback(async (id: string): Promise<void> => {
    const { error } = await supabase
      .from('projects')
      .delete()
      .eq('id', id);
    if (error) throw new Error(error.message);
    removeProject(id);
  }, [removeProject]);

  return {
    projects,
    isLoading,
    fetchProjects,
    fetchProject,
    createProject,
    editProject,
    changeStatus,
    deleteProject,
  };
};
