import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { router } from 'expo-router';
import { useProjects } from '../../src/hooks/useProjects';
import { COLORS } from '../../src/constants/colors';
import { ProjectStatus } from '../../src/types';

interface StatusOption {
  label: string;
  value: ProjectStatus;
}

const STATUS_OPTIONS: StatusOption[] = [
  { label: '応募中', value: 'applying' },
  { label: '面談中', value: 'interviewing' },
  { label: '交渉中', value: 'negotiating' },
  { label: '進行中', value: 'active' },
];

export default function NewProjectScreen() {
  const { createProject } = useProjects();
  const [isLoading, setIsLoading] = useState(false);

  const [name, setName] = useState('');
  const [clientName, setClientName] = useState('');
  const [platform, setPlatform] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('applying');
  const [budgetMax, setBudgetMax] = useState('');
  const [description, setDescription] = useState('');

  const handleCreate = async (): Promise<void> => {
    if (!name.trim()) {
      Alert.alert('入力エラー', '案件名を入力してください');
      return;
    }

    try {
      setIsLoading(true);
      await createProject({
        name: name.trim(),
        client_name: clientName.trim() || null,
        platform: platform.trim(),
        status,
        budget_min: null,
        budget_max: budgetMax ? (Number(budgetMax) || null) : null,
        agreed_amount: null,
        start_date: null,
        end_date: null,
        deadline: null,
        description: description.trim() || null,
        notes: null,
        tags: [],
        reply_status: 'none',
        last_contact_at: null,
      });
      router.back();
    } catch (err) {
      const message = err instanceof Error ? err.message : '案件作成に失敗しました';
      Alert.alert('エラー', message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.sectionLabel}>案件名 *</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="例: ECサイト開発"
          placeholderTextColor="#9CA3AF"
        />

        <Text style={styles.sectionLabel}>クライアント名</Text>
        <TextInput
          style={styles.input}
          value={clientName}
          onChangeText={setClientName}
          placeholder="例: 株式会社〇〇"
          placeholderTextColor="#9CA3AF"
        />

        <Text style={styles.sectionLabel}>プラットフォーム</Text>
        <TextInput
          style={styles.input}
          value={platform}
          onChangeText={setPlatform}
          placeholder="例: クラウドワークス"
          placeholderTextColor="#9CA3AF"
        />

        <Text style={styles.sectionLabel}>ステータス</Text>
        <View style={styles.statusRow}>
          {STATUS_OPTIONS.map((opt) => (
            <TouchableOpacity
              key={opt.value}
              style={[styles.statusBtn, status === opt.value && styles.statusBtnActive]}
              onPress={() => setStatus(opt.value)}
            >
              <Text
                style={[styles.statusBtnText, status === opt.value && styles.statusBtnTextActive]}
              >
                {opt.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.sectionLabel}>上限予算（円）</Text>
        <TextInput
          style={styles.input}
          value={budgetMax}
          onChangeText={setBudgetMax}
          placeholder="例: 150000"
          placeholderTextColor="#9CA3AF"
          keyboardType="numeric"
        />

        <Text style={styles.sectionLabel}>備考</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={description}
          onChangeText={setDescription}
          placeholder="案件の詳細やメモを入力"
          placeholderTextColor="#9CA3AF"
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />

        <TouchableOpacity
          style={[styles.submitBtn, isLoading && styles.submitBtnDisabled]}
          onPress={handleCreate}
          disabled={isLoading}
          activeOpacity={0.8}
        >
          {isLoading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.submitBtnText}>作成する</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: 20,
    gap: 4,
  },
  sectionLabel: {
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
    backgroundColor: COLORS.background,
  },
  textArea: {
    height: 100,
  },
  statusRow: {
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
  submitBtn: {
    backgroundColor: '#111827',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 32,
    marginBottom: 16,
  },
  submitBtnDisabled: {
    opacity: 0.5,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
