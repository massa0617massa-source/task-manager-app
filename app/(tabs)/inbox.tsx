import { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { router } from 'expo-router';
import { useMails } from '../../src/hooks/useMails';
import { COLORS } from '../../src/constants/colors';
import { Mail } from '../../src/types';

export default function InboxScreen() {
  const { fetchMails, syncGmail } = useMails();
  const [mails, setMails] = useState<Mail[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);

  const loadMails = useCallback(async (): Promise<void> => {
    try {
      const data = await fetchMails();
      setMails(data);
    } catch (err) {
      Alert.alert('エラー', err instanceof Error ? err.message : 'メールの取得に失敗しました');
    }
  }, [fetchMails]);

  useEffect(() => {
    let mounted = true;
    const init = async () => {
      await loadMails();
      if (mounted) setIsLoading(false);
    };
    void init();
    return () => { mounted = false; };
  }, [loadMails]);

  const handleSync = async (): Promise<void> => {
    try {
      setIsSyncing(true);
      const count = await syncGmail();
      await loadMails();
      Alert.alert('同期完了', `${count}件のメールを取得しました`);
    } catch (err) {
      Alert.alert('同期エラー', err instanceof Error ? err.message : 'Gmail同期に失敗しました');
    } finally {
      setIsSyncing(false);
    }
  };

  const unreadCount = mails.filter((m) => !m.is_read).length;
  const needReplyCount = mails.filter((m) => m.requires_reply && !m.is_replied).length;

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* ヘッダー操作バー */}
      <View style={styles.toolbar}>
        <View style={styles.badgeRow}>
          {unreadCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>未読 {unreadCount}</Text>
            </View>
          )}
          {needReplyCount > 0 && (
            <View style={[styles.badge, styles.badgeUrgent]}>
              <Text style={styles.badgeText}>返信待ち {needReplyCount}</Text>
            </View>
          )}
        </View>

        <TouchableOpacity
          style={[styles.syncBtn, isSyncing && styles.syncBtnDisabled]}
          onPress={handleSync}
          disabled={isSyncing}
          activeOpacity={0.8}
        >
          {isSyncing ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.syncBtnText}>Gmail同期</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* メール一覧 */}
      <FlatList
        data={mails}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={isSyncing} onRefresh={handleSync} />
        }
        renderItem={({ item }) => (
          <MailRow mail={item} onPress={() => router.push(`/mail/${item.id}`)} />
        )}
        ListEmptyComponent={
          <View style={styles.center}>
            <Text style={styles.emptyText}>メールがありません</Text>
            <Text style={styles.emptyHint}>「Gmail同期」でメールを取得できます</Text>
          </View>
        }
        contentContainerStyle={mails.length === 0 ? styles.emptyContainer : undefined}
      />
    </View>
  );
}

interface MailRowProps {
  mail: Mail;
  onPress: () => void;
}

function MailRow({ mail, onPress }: MailRowProps) {
  const receivedDate = mail.received_at
    ? new Date(mail.received_at).toLocaleDateString('ja-JP', {
        month: 'numeric',
        day: 'numeric',
      })
    : '';

  return (
    <TouchableOpacity
      style={[styles.mailRow, !mail.is_read && styles.mailRowUnread]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.mailMeta}>
        <Text style={[styles.mailFrom, !mail.is_read && styles.mailFromUnread]} numberOfLines={1}>
          {mail.from_name ?? mail.from_address ?? '不明'}
        </Text>
        <Text style={styles.mailDate}>{receivedDate}</Text>
      </View>

      <Text style={[styles.mailSubject, !mail.is_read && styles.mailSubjectUnread]} numberOfLines={1}>
        {mail.subject ?? '（件名なし）'}
      </Text>

      <View style={styles.mailBadgeRow}>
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
        {!mail.is_read && <View style={styles.unreadDot} />}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyContainer: {
    flex: 1,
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
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.background,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 6,
  },
  badge: {
    backgroundColor: '#6B7280',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeUrgent: {
    backgroundColor: '#EF4444',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
  syncBtn: {
    backgroundColor: '#111827',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    minWidth: 88,
    alignItems: 'center',
  },
  syncBtnDisabled: {
    opacity: 0.5,
  },
  syncBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  mailRow: {
    backgroundColor: COLORS.background,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 4,
  },
  mailRowUnread: {
    backgroundColor: '#F0F4FF',
  },
  mailMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  mailFrom: {
    fontSize: 14,
    color: COLORS.secondary,
    flex: 1,
    marginRight: 8,
  },
  mailFromUnread: {
    color: '#111827',
    fontWeight: '600',
  },
  mailDate: {
    fontSize: 11,
    color: '#9CA3AF',
  },
  mailSubject: {
    fontSize: 14,
    color: COLORS.secondary,
  },
  mailSubjectUnread: {
    color: '#111827',
    fontWeight: '500',
  },
  mailBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  replyBadge: {
    borderWidth: 1,
    borderColor: '#EF4444',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
  },
  replyBadgeText: {
    fontSize: 10,
    color: '#EF4444',
  },
  aiBadge: {
    borderWidth: 1,
    borderColor: '#8B5CF6',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
  },
  aiBadgeText: {
    fontSize: 10,
    color: '#8B5CF6',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#3B82F6',
    marginLeft: 'auto',
  },
});
