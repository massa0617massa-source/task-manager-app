import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Task, TaskPriority } from '../types';
import { COLORS } from '../constants/colors';

interface TaskItemProps {
  task: Task;
  onToggle: (task: Task) => Promise<void>;
  projectName?: string;
}

const PRIORITY_COLORS: Record<TaskPriority, string> = {
  urgent: '#EF4444',
  high: '#F59E0B',
  medium: '#3B82F6',
  low: '#9CA3AF',
};

const PRIORITY_LABELS: Record<TaskPriority, string> = {
  urgent: '緊急',
  high: '高',
  medium: '中',
  low: '低',
};

export function TaskItem({ task, onToggle, projectName }: TaskItemProps) {
  const isDone = task.status === 'done';

  const dueLabel = task.due_date
    ? new Date(task.due_date).toLocaleDateString('ja-JP', { month: 'numeric', day: 'numeric' })
    : null;

  const isOverdue =
    task.due_date && !isDone && new Date(task.due_date) < new Date();

  return (
    <View style={[styles.container, isDone && styles.containerDone]}>
      <TouchableOpacity
        style={styles.checkbox}
        onPress={() => onToggle(task)}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <View style={[styles.checkCircle, isDone && styles.checkCircleDone]}>
          {isDone && <Text style={styles.checkMark}>✓</Text>}
        </View>
      </TouchableOpacity>

      <View style={styles.body}>
        <View style={styles.titleRow}>
          <Text
            style={[styles.title, isDone && styles.titleDone]}
            numberOfLines={2}
          >
            {task.title}
          </Text>
          {task.ai_generated && (
            <View style={styles.aiBadge}>
              <Text style={styles.aiBadgeText}>AI</Text>
            </View>
          )}
        </View>

        <View style={styles.meta}>
          <View style={[styles.priorityBadge, { backgroundColor: PRIORITY_COLORS[task.priority] }]}>
            <Text style={styles.priorityText}>{PRIORITY_LABELS[task.priority]}</Text>
          </View>

          {projectName ? (
            <Text style={styles.projectName} numberOfLines={1}>
              {projectName}
            </Text>
          ) : null}

          {dueLabel ? (
            <Text style={[styles.dueDate, isOverdue && styles.dueDateOverdue]}>
              {isOverdue ? '⚠ ' : ''}{dueLabel}
            </Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.background,
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  containerDone: {
    opacity: 0.5,
  },
  checkbox: {
    paddingTop: 2,
  },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircleDone: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  checkMark: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  body: {
    flex: 1,
    gap: 6,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  title: {
    fontSize: 14,
    color: '#111827',
    flex: 1,
    lineHeight: 20,
  },
  titleDone: {
    textDecorationLine: 'line-through',
    color: COLORS.secondary,
  },
  aiBadge: {
    backgroundColor: '#8B5CF6',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  aiBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  priorityBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
  },
  priorityText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
  },
  projectName: {
    fontSize: 11,
    color: COLORS.secondary,
    flex: 1,
  },
  dueDate: {
    fontSize: 11,
    color: COLORS.secondary,
  },
  dueDateOverdue: {
    color: '#EF4444',
    fontWeight: '600',
  },
});
