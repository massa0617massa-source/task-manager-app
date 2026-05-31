import { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useProjects } from '../../src/hooks/useProjects';
import { COLORS } from '../../src/constants/colors';
import { Project, ProjectStatus } from '../../src/types';

const STATUS_OPTIONS: { label: string; value: ProjectStatus }[] = [
  { label: '応募中', value: 'applying' },
  { label: '面談中', value: 'interviewing' },
  { label: '交渉中', value: 'negotiating' },
  { label: '進行中', value: 'active' },
  { label: '完了', value: 'completed' },
  { label: '不採用', value: 'rejected' },
];

const STATUS_LABELS: Record<ProjectStatus, string> = {
  applying: '応募中',
  interviewing: '面談中',
  negotiating: '交渉中',
  active: '進行中',
  completed: '完了',
  rejected: '不採用',
};

export default function ProjectDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { fetchProject, changeStatus, deleteProject } = useProjects();

  const [project, setProject] = useState<Project | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isStatusChanging, setIsStatusChanging] = useState(false);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      if (!id) return;
      try {
        const data = await fetchProject(id);
        if (mounted) setProject(data);
      } finally {
        if (mounted) setIsLoading(false);
      }
    };
    void load();
    return () => { mounted = false; };
  }, [id, fetchProject]);

  const handleStatusChange = async (newStatus: ProjectStatus): Promise<void> => {
    if (!project || newStatus === project.status) return;
    try {
      setIsStatusChanging(true);
      await changeStatus(project.id, newStatus);
      setProject((prev) => (prev ? { ...prev, status: newStatus } : prev));
    } catch (err) {
      Alert.alert('エラー', err instanceof Error ? err.message : 'ステータス変更に失敗しました');
    } finally {
      setIsStatusChanging(false);
    }
  };

  const handleDelete = (): void => {
    if (!project) return;
    Alert.alert('案件を削除', `「${project.name}」を削除しますか？`, [
      { text: 'キャンセル', style: 'cancel' },
      {
        text: '削除',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteProject(project.id);
            router.back();
          } catch (err) {
            Alert.alert('エラー', err instanceof Error ? err.message : '削除に失敗しました');
          }
        },
      },
    ]);
  };

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (!project) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>案件が見つかりません</Text>
      </View>
    );
  }

  const budget = project.agreed_amount
    ? `¥${project.agreed_amount.toLocaleString()}（確定）`
    : project.budget_max
    ? `〜¥${project.budget_max.toLocaleString()}`
    : '未設定';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* ヘッダー情報 */}
      <View style={styles.section}>
        <Text style={styles.projectName}>{project.name}</Text>
        {project.client_name ? (
          <Text style={styles.clientName}>{project.client_name}</Text>
        ) : null}
        {project.platform ? (
          <Text style={styles.platform}>{project.platform}</Text>
        ) : null}
      </View>

      {/* 詳細 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>詳細情報</Text>
        <InfoRow label="予算" value={budget} />
        {project.deadline ? (
          <InfoRow
            label="締切"
            value={new Date(project.deadline).toLocaleDateString('ja-JP')}
          />
        ) : null}
        {project.start_date ? (
          <InfoRow
            label="開始日"
            value={new Date(project.start_date).toLocaleDateString('ja-JP')}
          />
        ) : null}
        {project.last_contact_at ? (
          <InfoRow
            label="最終連絡"
            value={new Date(project.last_contact_at).toLocaleDateString('ja-JP')}
          />
        ) : null}
      </View>

      {/* ステータス変更 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>ステータス変更</Text>
        {isStatusChanging ? (
          <ActivityIndicator color={COLORS.primary} style={{ marginTop: 8 }} />
        ) : (
          <View style={styles.statusGrid}>
            {STATUS_OPTIONS.map((opt) => (
              <TouchableOpacity
                key={opt.value}
                style={[
                  styles.statusBtn,
                  project.status === opt.value && styles.statusBtnActive,
                ]}
                onPress={() => handleStatusChange(opt.value)}
              >
                <Text
                  style={[
                    styles.statusBtnText,
                    project.status === opt.value && styles.statusBtnTextActive,
                  ]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>

      {/* メモ */}
      {project.description ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>メモ</Text>
          <Text style={styles.description}>{project.description}</Text>
        </View>
      ) : null}

      {/* 削除ボタン */}
      <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
        <Text style={styles.deleteBtnText}>この案件を削除</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

interface InfoRowProps {
  label: string;
  value: string;
}

function InfoRow({ label, value }: InfoRowProps) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },
  content: {
    padding: 16,
    gap: 12,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    color: COLORS.secondary,
    fontSize: 15,
  },
  section: {
    backgroundColor: COLORS.background,
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.secondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  projectName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  clientName: {
    fontSize: 14,
    color: COLORS.secondary,
    marginBottom: 2,
  },
  platform: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surface,
  },
  infoLabel: {
    fontSize: 14,
    color: COLORS.secondary,
  },
  infoValue: {
    fontSize: 14,
    color: '#111827',
    fontWeight: '500',
  },
  statusGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statusBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statusBtnActive: {
    backgroundColor: '#111827',
    borderColor: '#111827',
  },
  statusBtnText: {
    fontSize: 13,
    color: COLORS.secondary,
  },
  statusBtnTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  description: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 22,
  },
  deleteBtn: {
    marginTop: 8,
    marginBottom: 32,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EF4444',
    borderRadius: 8,
  },
  deleteBtnText: {
    color: '#EF4444',
    fontSize: 14,
    fontWeight: '600',
  },
});
