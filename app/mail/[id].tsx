import { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { supabase } from '../../src/lib/supabase';
import { useMails } from '../../src/hooks/useMails';
import { useAuthStore } from '../../src/stores/authStore';
import { COLORS } from '../../src/constants/colors';
import { Mail } from '../../src/types';

export default function MailDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuthStore();
  const { markRead, markReplied, analyzeMail } = useMails();

  const [mail, setMail] = useState<Mail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      if (!id || !user) return;
      try {
        const { data, error } = await supabase
          .from('mails')
          .select('*')
          .eq('id', id)
          .eq('user_id', user.id)
          .single();
        if (error) throw error;
        if (mounted) {
          setMail(data as Mail);
          if (!(data as Mail).is_read) {
            await markRead(id);
          }
        }
      } catch (err) {
        Alert.alert('エラー', err instanceof Error ? err.message : 'メールの取得に失敗しました');
      } finally {
        if (mounted) setIsLoading(false);
      }
    };
    void load();
    return () => { mounted = false; };
  }, [id, user, markRead]);

  const handleAnalyze = async (): Promise<void> => {
    if (!id) return;
    try {
      setIsAnalyzing(true);
      await analyzeMail(id);
      // 更新後のデータを再取得
      const { data } = await supabase
        .from('mails')
        .select('*')
        .eq('id', id)
        .single();
      if (data) setMail(data as Mail);
      Alert.alert('解析完了', 'AIによる解析が完了しました');
    } catch (err) {
      Alert.alert('解析エラー', err instanceof Error ? err.message : '解析に失敗しました');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleMarkReplied = async (): Promise<void> => {
    if (!id) return;
    try {
      await markReplied(id);
      setMail((prev) => prev ? { ...prev, is_replied: true, requires_reply: false } : prev);
      Alert.alert('', '返信済みにしました');
    } catch (err) {
      Alert.alert('エラー', err instanceof Error ? err.message : '更新に失敗しました');
    }
  };

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (!mail) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>メールが見つかりません</Text>
      </View>
    );
  }

  const receivedDate = mail.received_at
    ? new Date(mail.received_at).toLocaleString('ja-JP')
    : '';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* ヘッダー情報 */}
      <View style={styles.section}>
        <Text style={styles.subject}>{mail.subject ?? '（件名なし）'}</Text>
        <View style={styles.metaRow}>
          <Text style={styles.from}>
            {mail.from_name ? `${mail.from_name} <${mail.from_address}>` : mail.from_address}
          </Text>
        </View>
        <Text style={styles.date}>{receivedDate}</Text>
      </View>

      {/* バッジ */}
      {(mail.requires_reply && !mail.is_replied) || mail.ai_analyzed ? (
        <View style={styles.badgeRow}>
          {mail.requires_reply && !mail.is_replied && (
            <View style={styles.replyBadge}>
              <Text style={styles.replyBadgeText}>返信待ち</Text>
            </View>
          )}
          {mail.ai_analyzed && (
            <View style={styles.aiBadge}>
              <Text style={styles.aiBadgeText}>AI解析済み</Text>
            </View>
          )}
        </View>
      ) : null}

      {/* AI解析結果 */}
      {mail.ai_analyzed && mail.ai_summary ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>AI サマリー</Text>
          <Text style={styles.aiSummary}>{mail.ai_summary}</Text>
        </View>
      ) : null}

      {/* AI提案タスク */}
      {mail.ai_extracted_tasks.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>AI提案タスク</Text>
          {mail.ai_extracted_tasks.map((task, i) => (
            <View key={i} style={styles.aiItem}>
              <Text style={styles.aiItemTitle}>{task.title}</Text>
              {task.due_date ? (
                <Text style={styles.aiItemMeta}>期限: {task.due_date}</Text>
              ) : null}
              <TouchableOpacity
                style={styles.approveBtn}
                onPress={async () => {
                  try {
                    const { error } = await supabase.from('tasks').insert({
                      title: task.title,
                      description: task.description ?? null,
                      due_date: task.due_date ?? null,
                      priority: task.priority ?? 'medium',
                      status: 'todo',
                      ai_generated: true,
                      source_mail_id: mail.id,
                    });
                    if (error) throw error;
                    Alert.alert('', 'タスクに追加しました');
                  } catch (err) {
                    Alert.alert('エラー', err instanceof Error ? err.message : '追加に失敗しました');
                  }
                }}
              >
                <Text style={styles.approveBtnText}>タスクに追加</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      ) : null}

      {/* AI提案スケジュール */}
      {mail.ai_extracted_schedule.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>AI提案スケジュール</Text>
          {mail.ai_extracted_schedule.map((item, i) => (
            <View key={i} style={styles.aiItem}>
              <Text style={styles.aiItemTitle}>{item.title}</Text>
              <Text style={styles.aiItemMeta}>{item.start_at}</Text>
              <TouchableOpacity
                style={styles.approveBtn}
                onPress={async () => {
                  try {
                    const { error } = await supabase.from('schedules').insert({
                      title: item.title,
                      type: item.type ?? 'meeting',
                      start_at: item.start_at,
                      end_at: item.end_at ?? null,
                      location: item.location ?? null,
                      is_online: item.is_online ?? false,
                      ai_generated: true,
                      source_mail_id: mail.id,
                      reminder_min: 30,
                    });
                    if (error) throw error;
                    Alert.alert('', 'スケジュールに追加しました');
                  } catch (err) {
                    Alert.alert('エラー', err instanceof Error ? err.message : '追加に失敗しました');
                  }
                }}
              >
                <Text style={styles.approveBtnText}>スケジュールに追加</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      ) : null}

      {/* 本文 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>本文</Text>
        <Text style={styles.body}>{mail.body_text ?? '（本文なし）'}</Text>
      </View>

      {/* アクション */}
      {!mail.ai_analyzed && (
        <TouchableOpacity
          style={[styles.analyzeBtn, isAnalyzing && styles.btnDisabled]}
          onPress={handleAnalyze}
          disabled={isAnalyzing}
          activeOpacity={0.8}
        >
          {isAnalyzing ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.analyzeBtnText}>AIで解析する</Text>
          )}
        </TouchableOpacity>
      )}

      {mail.requires_reply && !mail.is_replied ? (
        <TouchableOpacity style={styles.replyBtn} onPress={handleMarkReplied} activeOpacity={0.8}>
          <Text style={styles.replyBtnText}>返信済みにする</Text>
        </TouchableOpacity>
      ) : null}
    </ScrollView>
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
    paddingBottom: 40,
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
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.secondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  subject: {
    fontSize: 17,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  metaRow: {
    marginBottom: 4,
  },
  from: {
    fontSize: 13,
    color: COLORS.secondary,
  },
  date: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  replyBadge: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#EF4444',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  replyBadgeText: {
    color: '#EF4444',
    fontSize: 12,
    fontWeight: '600',
  },
  aiBadge: {
    backgroundColor: '#F5F3FF',
    borderWidth: 1,
    borderColor: '#8B5CF6',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  aiBadgeText: {
    color: '#8B5CF6',
    fontSize: 12,
    fontWeight: '600',
  },
  aiSummary: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 22,
  },
  aiItem: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surface,
  },
  aiItemTitle: {
    fontSize: 14,
    color: '#111827',
    fontWeight: '500',
  },
  aiItemMeta: {
    fontSize: 12,
    color: COLORS.secondary,
    marginTop: 2,
  },
  body: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 22,
  },
  analyzeBtn: {
    backgroundColor: '#8B5CF6',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 4,
  },
  analyzeBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  approveBtn: {
    marginTop: 8,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#10B981',
    alignSelf: 'flex-start',
  },
  approveBtnText: {
    fontSize: 12,
    color: '#10B981',
    fontWeight: '600',
  },
  btnDisabled: {
    opacity: 0.5,
  },
  replyBtn: {
    backgroundColor: '#10B981',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 16,
  },
  replyBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
});
