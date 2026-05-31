import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Project, ProjectStatus, ReplyStatus } from '../types';
import { COLORS } from '../constants/colors';

interface ProjectCardProps {
  project: Project;
  onPress: () => void;
}

const STATUS_LABELS: Record<ProjectStatus, string> = {
  applying: '応募中',
  interviewing: '面談中',
  negotiating: '交渉中',
  active: '進行中',
  completed: '完了',
  rejected: '不採用',
};

const STATUS_COLORS: Record<ProjectStatus, string> = {
  applying: '#F59E0B',
  interviewing: '#3B82F6',
  negotiating: '#8B5CF6',
  active: '#10B981',
  completed: '#6B7280',
  rejected: '#EF4444',
};

const REPLY_LABELS: Partial<Record<ReplyStatus, string>> = {
  waiting_reply: '返信待ち',
  replied: '返信済み',
};

export function ProjectCard({ project, onPress }: ProjectCardProps) {
  const budget = project.agreed_amount
    ? `¥${project.agreed_amount.toLocaleString()}`
    : project.budget_max
    ? `〜¥${project.budget_max.toLocaleString()}`
    : '未設定';

  const lastContact = project.last_contact_at
    ? new Date(project.last_contact_at).toLocaleDateString('ja-JP')
    : null;

  const replyLabel = REPLY_LABELS[project.reply_status];

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.header}>
        <Text style={styles.name} numberOfLines={1}>
          {project.name}
        </Text>
        <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[project.status] }]}>
          <Text style={styles.statusText}>{STATUS_LABELS[project.status]}</Text>
        </View>
      </View>

      {project.client_name ? (
        <Text style={styles.client} numberOfLines={1}>
          {project.client_name}
        </Text>
      ) : null}

      <View style={styles.footer}>
        <Text style={styles.meta}>{budget}</Text>

        {replyLabel ? (
          <View
            style={[
              styles.replyBadge,
              project.reply_status === 'waiting_reply' && styles.replyBadgeUrgent,
            ]}
          >
            <Text
              style={[
                styles.replyText,
                project.reply_status === 'waiting_reply' && styles.replyTextUrgent,
              ]}
            >
              {replyLabel}
            </Text>
          </View>
        ) : null}

        {lastContact ? (
          <Text style={styles.meta}>最終連絡: {lastContact}</Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.background,
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  name: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
    marginRight: 8,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
  client: {
    fontSize: 13,
    color: COLORS.secondary,
    marginBottom: 8,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  meta: {
    fontSize: 12,
    color: COLORS.secondary,
  },
  replyBadge: {
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
  },
  replyBadgeUrgent: {
    borderColor: '#EF4444',
  },
  replyText: {
    fontSize: 11,
    color: COLORS.secondary,
  },
  replyTextUrgent: {
    color: '#EF4444',
  },
});
