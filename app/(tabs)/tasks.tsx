import { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import { useTasks } from '../../src/hooks/useTasks';
import { TaskItem } from '../../src/components/TaskItem';
import { COLORS } from '../../src/constants/colors';
import { Task, TaskPriority } from '../../src/types';

interface PriorityFilter {
  label: string;
  value: TaskPriority | 'all';
}

const PRIORITY_FILTERS: PriorityFilter[] = [
  { label: '全て', value: 'all' },
  { label: '緊急', value: 'urgent' },
  { label: '高', value: 'high' },
  { label: '中', value: 'medium' },
  { label: '低', value: 'low' },
];

const PRIORITY_OPTIONS: { label: string; value: TaskPriority }[] = [
  { label: '緊急', value: 'urgent' },
  { label: '高', value: 'high' },
  { label: '中', value: 'medium' },
  { label: '低', value: 'low' },
];

export default function TasksScreen() {
  const { tasks, isLoading, fetchTasks, createTask, toggleDone } = useTasks();
  const [activeFilter, setActiveFilter] = useState<TaskPriority | 'all'>('all');
  const [showModal, setShowModal] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    void fetchTasks();
  }, [fetchTasks]);

  const filtered =
    activeFilter === 'all' ? tasks : tasks.filter((t) => t.priority === activeFilter);

  const activeTasks = filtered.filter((t) => t.status !== 'done');
  const doneTasks = filtered.filter((t) => t.status === 'done');

  const handleToggle = useCallback(async (task: Task): Promise<void> => {
    try {
      await toggleDone(task);
    } catch (err) {
      Alert.alert('エラー', err instanceof Error ? err.message : '更新に失敗しました');
    }
  }, [toggleDone]);

  const resetForm = () => {
    setTitle('');
    setPriority('medium');
    setDueDate('');
    setDescription('');
  };

  const handleCreate = async (): Promise<void> => {
    if (!title.trim()) {
      Alert.alert('入力エラー', 'タスク名を入力してください');
      return;
    }
    try {
      setIsCreating(true);
      await createTask({
        title: title.trim(),
        description: description.trim() || null,
        priority,
        status: 'todo',
        due_date: dueDate.trim() || null,
        ai_generated: false,
        project_id: null,
        source_mail_id: null,
      });
      resetForm();
      setShowModal(false);
    } catch (err) {
      Alert.alert('エラー', err instanceof Error ? err.message : '作成に失敗しました');
    } finally {
      setIsCreating(false);
    }
  };

  const renderSection = (label: string, data: Task[]) => {
    if (data.length === 0) return null;
    return (
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>{label}（{data.length}）</Text>
        {data.map((task) => (
          <TaskItem key={task.id} task={task} onToggle={handleToggle} />
        ))}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* 優先度フィルタ */}
      <View style={styles.filterContainer}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={PRIORITY_FILTERS}
          keyExtractor={(item) => item.value}
          contentContainerStyle={styles.filterList}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.filterTab, activeFilter === item.value && styles.filterTabActive]}
              onPress={() => setActiveFilter(item.value)}
            >
              <Text
                style={[
                  styles.filterTabText,
                  activeFilter === item.value && styles.filterTabTextActive,
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {/* タスクリスト */}
      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.listContent}>
          {renderSection('未完了', activeTasks)}
          {renderSection('完了済み', doneTasks)}
          {activeTasks.length === 0 && doneTasks.length === 0 && (
            <View style={styles.center}>
              <Text style={styles.emptyText}>タスクがありません</Text>
              <Text style={styles.emptyHint}>右下の ＋ から追加できます</Text>
            </View>
          )}
        </ScrollView>
      )}

      {/* FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setShowModal(true)}
        activeOpacity={0.8}
      >
        <Text style={styles.fabText}>＋</Text>
      </TouchableOpacity>

      {/* 新規タスクモーダル */}
      <Modal
        visible={showModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => { resetForm(); setShowModal(false); }}
      >
        <KeyboardAvoidingView
          style={styles.modalContainer}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => { resetForm(); setShowModal(false); }}>
              <Text style={styles.modalCancel}>キャンセル</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>タスクを追加</Text>
            <TouchableOpacity onPress={handleCreate} disabled={isCreating}>
              {isCreating ? (
                <ActivityIndicator color="#111827" />
              ) : (
                <Text style={styles.modalDone}>追加</Text>
              )}
            </TouchableOpacity>
          </View>

          <ScrollView
            contentContainerStyle={styles.modalContent}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={styles.fieldLabel}>タスク名 *</Text>
            <TextInput
              style={styles.input}
              value={title}
              onChangeText={setTitle}
              placeholder="例: 提案書を送る"
              placeholderTextColor="#9CA3AF"
              autoFocus
            />

            <Text style={styles.fieldLabel}>優先度</Text>
            <View style={styles.priorityRow}>
              {PRIORITY_OPTIONS.map((opt) => (
                <TouchableOpacity
                  key={opt.value}
                  style={[styles.priorityBtn, priority === opt.value && styles.priorityBtnActive]}
                  onPress={() => setPriority(opt.value)}
                >
                  <Text
                    style={[
                      styles.priorityBtnText,
                      priority === opt.value && styles.priorityBtnTextActive,
                    ]}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.fieldLabel}>期限（YYYY-MM-DD）</Text>
            <TextInput
              style={styles.input}
              value={dueDate}
              onChangeText={setDueDate}
              placeholder="例: 2026-05-10"
              placeholderTextColor="#9CA3AF"
              keyboardType="numbers-and-punctuation"
            />

            <Text style={styles.fieldLabel}>メモ</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={description}
              onChangeText={setDescription}
              placeholder="詳細を入力"
              placeholderTextColor="#9CA3AF"
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },
  filterContainer: {
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  filterList: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 6,
  },
  filterTab: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
  },
  filterTabActive: {
    backgroundColor: '#111827',
  },
  filterTabText: {
    fontSize: 12,
    color: COLORS.secondary,
  },
  filterTabTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  listContent: {
    padding: 16,
    gap: 16,
    paddingBottom: 100,
  },
  section: {
    gap: 8,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.secondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  center: {
    paddingTop: 80,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 15,
    color: COLORS.secondary,
    marginBottom: 8,
  },
  emptyHint: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
  fabText: {
    color: '#FFFFFF',
    fontSize: 24,
    lineHeight: 28,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  modalCancel: {
    fontSize: 15,
    color: COLORS.secondary,
  },
  modalDone: {
    fontSize: 15,
    color: '#111827',
    fontWeight: '700',
  },
  modalContent: {
    padding: 20,
    gap: 4,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.secondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 16,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: '#111827',
  },
  textArea: {
    height: 80,
  },
  priorityRow: {
    flexDirection: 'row',
    gap: 8,
  },
  priorityBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  priorityBtnActive: {
    backgroundColor: '#111827',
    borderColor: '#111827',
  },
  priorityBtnText: {
    fontSize: 13,
    color: COLORS.secondary,
  },
  priorityBtnTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
