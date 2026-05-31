import { useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { useProjects } from '../../src/hooks/useProjects';
import { useTasks } from '../../src/hooks/useTasks';
import { useAuthStore } from '../../src/stores/authStore';
import { COLORS } from '../../src/constants/colors';
import { Task, Project } from '../../src/types';

const TODAY = new Date().toISOString().split('T')[0];

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'おはようございます';
  if (hour < 18) return 'こんにちは';
  return 'こんばんは';
}

export default function DashboardScreen() {
  const { user } = useAuthStore();
  const { projects, isLoading: projectsLoading, fetchProjects } = useProjects();
  const { tasks, isLoading: tasksLoading, fetchTasks } = useTasks();

  const isLoading = projectsLoading || tasksLoading;

  useEffect(() => {
    void fetchProjects();
    void fetchTasks();
  }, [fetchProjects, fetchTasks]);

  // 緊急タスク（urgent + 未完了）
  const urgentTasks = useMemo(
    () => tasks.filter((t) => t.priority === 'urgent' && t.status !== 'done'),
    [tasks]
  );

  // 今日のタスク（due_date = 今日 + 未完了）
  const todayTasks = useMemo(
    () => tasks.filter((t) => t.due_date === TODAY && t.status !== 'done'),
    [tasks]
  );

  // 進行中案件
  const activeProjects = useMemo(
    () => projects.filter((p) => p.status === 'active'),
    [projects]
  );

  // 進行中案件の合計確定報酬
  const totalRevenue = useMemo(
    () => activeProjects.reduce((sum, p) => sum + (p.agreed_amount ?? 0), 0),
    [activeProjects]
  );

  // 未返信案件
  const waitingReply = useMemo(
    () => projects.filter((p) => p.reply_status === 'waiting_reply'),
    [projects]
  );

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* ヘッダー */}
      <View style={styles.header}>
        <Text style={styles.greeting}>{getGreeting()}</Text>
        <Text style={styles.dateText}>
          {new Date().toLocaleDateString('ja-JP', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            weekday: 'short',
          })}
        </Text>
      </View>

      {/* サマリーカード */}
      <View style={styles.summaryRow}>
        <SummaryCard
          label="進行中案件"
          value={String(activeProjects.length)}
          sub={totalRevenue > 0 ? `¥${totalRevenue.toLocaleString()}` : ''}
          onPress={() => router.push('/(tabs)/projects')}
        />
        <SummaryCard
          label="今日のタスク"
          value={String(todayTasks.length)}
          onPress={() => router.push('/(tabs)/tasks')}
        />
        <SummaryCard
          label="未返信"
          value={String(waitingReply.length)}
          highlight={waitingReply.length > 0}
          onPress={() => router.push('/(tabs)/projects')}
        />
      </View>

      {/* 緊急対応 */}
      {urgentTasks.length > 0 && (
        <Section title="緊急対応が必要">
          {urgentTasks.slice(0, 3).map((task) => (
            <TaskRow key={task.id} task={task} onPress={() => router.push('/(tabs)/tasks')} />
          ))}
          {urgentTasks.length > 3 && (
            <TouchableOpacity onPress={() => router.push('/(tabs)/tasks')}>
              <Text style={styles.moreLink}>+ {urgentTasks.length - 3}件を見る</Text>
            </TouchableOpacity>
          )}
        </Section>
      )}

      {/* 今日のタスク */}
      {todayTasks.length > 0 && (
        <Section title="今日のタスク">
          {todayTasks.slice(0, 5).map((task) => (
            <TaskRow key={task.id} task={task} onPress={() => router.push('/(tabs)/tasks')} />
          ))}
          {todayTasks.length > 5 && (
            <TouchableOpacity onPress={() => router.push('/(tabs)/tasks')}>
              <Text style={styles.moreLink}>+ {todayTasks.length - 5}件を見る</Text>
            </TouchableOpacity>
          )}
        </Section>
      )}

      {/* 未返信案件 */}
      {waitingReply.length > 0 && (
        <Section title="未返信の案件">
          {waitingReply.slice(0, 3).map((project) => (
            <ProjectRow
              key={project.id}
              project={project}
              onPress={() => router.push(`/project/${project.id}`)}
            />
          ))}
        </Section>
      )}

      {urgentTasks.length === 0 && todayTasks.length === 0 && waitingReply.length === 0 && (
        <View style={styles.allDone}>
          <Text style={styles.allDoneText}>今日の緊急タスクはありません</Text>
          <Text style={styles.allDoneHint}>お疲れ様です！</Text>
        </View>
      )}
    </ScrollView>
  );
}

// ── 内部コンポーネント ──

interface SummaryCardProps {
  label: string;
  value: string;
  sub?: string;
  highlight?: boolean;
  onPress: () => void;
}

function SummaryCard({ label, value, sub, highlight, onPress }: SummaryCardProps) {
  return (
    <TouchableOpacity
      style={[styles.summaryCard, highlight && styles.summaryCardHighlight]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Text style={[styles.summaryValue, highlight && styles.summaryValueHighlight]}>
        {value}
      </Text>
      <Text style={styles.summaryLabel}>{label}</Text>
      {sub ? <Text style={styles.summarySub}>{sub}</Text> : null}
    </TouchableOpacity>
  );
}

interface SectionProps {
  title: string;
  children: React.ReactNode;
}

function Section({ title, children }: SectionProps) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

interface TaskRowProps {
  task: Task;
  onPress: () => void;
}

function TaskRow({ task, onPress }: TaskRowProps) {
  return (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.rowDot} />
      <Text style={styles.rowText} numberOfLines={1}>
        {task.title}
      </Text>
      {task.due_date ? (
        <Text style={styles.rowMeta}>
          {new Date(task.due_date).toLocaleDateString('ja-JP', { month: 'numeric', day: 'numeric' })}
        </Text>
      ) : null}
    </TouchableOpacity>
  );
}

interface ProjectRowProps {
  project: Project;
  onPress: () => void;
}

function ProjectRow({ project, onPress }: ProjectRowProps) {
  return (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.7}>
      <View style={[styles.rowDot, { backgroundColor: '#EF4444' }]} />
      <Text style={styles.rowText} numberOfLines={1}>
        {project.name}
      </Text>
      {project.last_contact_at ? (
        <Text style={styles.rowMeta}>
          {new Date(project.last_contact_at).toLocaleDateString('ja-JP', {
            month: 'numeric',
            day: 'numeric',
          })}
        </Text>
      ) : null}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },
  content: {
    padding: 16,
    gap: 16,
    paddingBottom: 40,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    paddingVertical: 8,
  },
  greeting: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  dateText: {
    fontSize: 13,
    color: COLORS.secondary,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 10,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  summaryCardHighlight: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },
  summaryValue: {
    fontSize: 26,
    fontWeight: '700',
    color: '#111827',
  },
  summaryValueHighlight: {
    color: '#EF4444',
  },
  summaryLabel: {
    fontSize: 10,
    color: COLORS.secondary,
    marginTop: 2,
    textAlign: 'center',
  },
  summarySub: {
    fontSize: 10,
    color: '#10B981',
    marginTop: 2,
    fontWeight: '600',
  },
  section: {
    backgroundColor: COLORS.background,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.secondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surface,
  },
  sectionBody: {
    paddingVertical: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surface,
  },
  rowDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.secondary,
  },
  rowText: {
    flex: 1,
    fontSize: 14,
    color: '#111827',
  },
  rowMeta: {
    fontSize: 12,
    color: COLORS.secondary,
  },
  moreLink: {
    fontSize: 13,
    color: COLORS.secondary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    textDecorationLine: 'underline',
  },
  allDone: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  allDoneText: {
    fontSize: 16,
    color: COLORS.secondary,
    marginBottom: 8,
  },
  allDoneHint: {
    fontSize: 14,
    color: '#9CA3AF',
  },
});
