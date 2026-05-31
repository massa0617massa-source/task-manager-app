export type ProjectStatus = 'applying' | 'interviewing' | 'negotiating' | 'active' | 'completed' | 'rejected';
export type TaskStatus = 'todo' | 'in_progress' | 'done' | 'cancelled';
export type TaskPriority = 'urgent' | 'high' | 'medium' | 'low';
/** @deprecated Use TaskPriority */
export type Priority = TaskPriority;
export type ReplyStatus = 'none' | 'waiting_reply' | 'replied' | 'no_reply_needed';

export interface Project {
  id: string;
  user_id: string;
  name: string;
  client_name: string | null;
  platform: string;
  status: ProjectStatus;
  budget_min: number | null;
  budget_max: number | null;
  agreed_amount: number | null;
  start_date: string | null;
  end_date: string | null;
  deadline: string | null;
  description: string | null;
  notes: string | null;
  tags: string[];
  reply_status: ReplyStatus;
  last_contact_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Task {
  id: string;
  user_id: string;
  project_id: string | null;
  title: string;
  description: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  due_date: string | null;
  ai_generated: boolean;
  source_mail_id: string | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
}

export interface Schedule {
  id: string;
  user_id: string;
  project_id: string | null;
  title: string;
  type: 'interview' | 'deadline' | 'meeting' | 'payment' | 'application_deadline';
  start_at: string;
  end_at: string | null;
  location: string | null;
  is_online: boolean;
  ai_generated: boolean;
  source_mail_id: string | null;
  reminder_min: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Mail {
  id: string;
  user_id: string;
  project_id: string | null;
  provider: 'gmail' | 'imap';
  external_id: string | null;
  thread_id: string | null;
  from_address: string | null;
  from_name: string | null;
  subject: string | null;
  received_at: string | null;
  body_text: string | null;
  is_read: boolean;
  is_replied: boolean;
  requires_reply: boolean;
  ai_analyzed: boolean;
  ai_summary: string | null;
  ai_extracted_tasks: AITask[];
  ai_extracted_schedule: AIScheduleItem[];
  created_at: string;
}

export interface AITask {
  title: string;
  description: string | null;
  due_date: string | null;
  priority: TaskPriority;
}

export interface AIScheduleItem {
  title: string;
  type: 'interview' | 'meeting' | 'deadline' | 'application_deadline';
  start_at: string;
  end_at: string | null;
  location: string | null;
  is_online: boolean;
}
