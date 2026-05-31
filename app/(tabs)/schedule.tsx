import { useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { Calendar, DateData } from 'react-native-calendars';
import { useSchedules } from '../../src/hooks/useSchedules';
import { COLORS } from '../../src/constants/colors';
import { Schedule } from '../../src/types';

type MarkedDates = Record<string, {
  marked?: boolean;
  dots?: { key: string; color: string }[];
  selected?: boolean;
  selectedColor?: string;
}>;

const TYPE_COLORS: Record<string, string> = {
  interview: '#3B82F6',
  deadline: '#EF4444',
  meeting: '#10B981',
  payment: '#F59E0B',
  application_deadline: '#8B5CF6',
};

const TYPE_LABELS: Record<string, string> = {
  interview: '面談',
  deadline: '締切',
  meeting: 'ミーティング',
  payment: '入金',
  application_deadline: '応募締切',
};

export default function ScheduleScreen() {
  const { fetchSchedules } = useSchedules();
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const data = await fetchSchedules();
        if (mounted) setSchedules(data);
      } catch (err) {
        Alert.alert('エラー', err instanceof Error ? err.message : '予定の取得に失敗しました');
      } finally {
        if (mounted) setIsLoading(false);
      }
    };
    void load();
    return () => { mounted = false; };
  }, [fetchSchedules]);

  // カレンダーのドットマーク生成
  const markedDates = useMemo<MarkedDates>(() => {
    const marks: MarkedDates = {};

    schedules.forEach((s) => {
      const dateStr = s.start_at.split('T')[0];
      if (!marks[dateStr]) {
        marks[dateStr] = { marked: true, dots: [] };
      }
      const dots = marks[dateStr].dots ?? [];
      if (dots.length < 3) {
        dots.push({ key: s.id, color: TYPE_COLORS[s.type] ?? '#6B7280' });
      }
      marks[dateStr] = { ...marks[dateStr], dots };
    });

    // 選択日をハイライト
    if (marks[selectedDate]) {
      marks[selectedDate] = {
        ...marks[selectedDate],
        selected: true,
        selectedColor: '#111827',
      };
    } else {
      marks[selectedDate] = { selected: true, selectedColor: '#111827' };
    }

    return marks;
  }, [schedules, selectedDate]);

  // 選択日のイベント
  const dayEvents = useMemo(
    () => schedules.filter((s) => s.start_at.startsWith(selectedDate)),
    [schedules, selectedDate]
  );

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* カレンダー */}
      <Calendar
        markingType="multi-dot"
        markedDates={markedDates}
        onDayPress={(day: DateData) => setSelectedDate(day.dateString)}
        theme={{
          todayTextColor: '#4F46E5',
          selectedDayBackgroundColor: '#111827',
          arrowColor: '#111827',
          dotColor: '#111827',
          textDayFontSize: 14,
          textMonthFontSize: 15,
          textMonthFontWeight: '700',
        }}
      />

      {/* 選択日のイベントリスト */}
      <View style={styles.dayHeader}>
        <Text style={styles.dayHeaderText}>
          {new Date(selectedDate + 'T00:00:00').toLocaleDateString('ja-JP', {
            month: 'long',
            day: 'numeric',
            weekday: 'short',
          })}
        </Text>
        <Text style={styles.eventCount}>{dayEvents.length}件</Text>
      </View>

      <ScrollView contentContainerStyle={styles.eventList}>
        {dayEvents.length === 0 ? (
          <View style={styles.emptyDay}>
            <Text style={styles.emptyDayText}>この日の予定はありません</Text>
          </View>
        ) : (
          dayEvents.map((event) => (
            <EventItem
              key={event.id}
              event={event}
              onPress={event.project_id ? () => router.push(`/project/${event.project_id}`) : undefined}
            />
          ))
        )}
      </ScrollView>
    </View>
  );
}

interface EventItemProps {
  event: Schedule;
  onPress?: () => void;
}

function EventItem({ event, onPress }: EventItemProps) {
  const startTime = new Date(event.start_at).toLocaleTimeString('ja-JP', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const endTime = event.end_at
    ? new Date(event.end_at).toLocaleTimeString('ja-JP', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  return (
    <TouchableOpacity
      style={styles.eventItem}
      onPress={onPress}
      disabled={!onPress}
      activeOpacity={onPress ? 0.7 : 1}
    >
      <View
        style={[styles.eventBar, { backgroundColor: TYPE_COLORS[event.type] ?? '#6B7280' }]}
      />
      <View style={styles.eventBody}>
        <View style={styles.eventHeader}>
          <Text style={styles.eventTitle} numberOfLines={1}>
            {event.title}
          </Text>
          {event.ai_generated && (
            <View style={styles.aiBadge}>
              <Text style={styles.aiBadgeText}>AI</Text>
            </View>
          )}
        </View>

        <View style={styles.eventMeta}>
          <View style={[styles.typeBadge, { backgroundColor: TYPE_COLORS[event.type] ?? '#6B7280' }]}>
            <Text style={styles.typeBadgeText}>{TYPE_LABELS[event.type] ?? event.type}</Text>
          </View>
          <Text style={styles.timeText}>
            {startTime}{endTime ? ` 〜 ${endTime}` : ''}
          </Text>
          {event.location ? (
            <Text style={styles.locationText} numberOfLines={1}>
              {event.is_online ? '🌐 ' : '📍 '}{event.location}
            </Text>
          ) : event.is_online ? (
            <Text style={styles.locationText}>🌐 オンライン</Text>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  dayHeaderText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  eventCount: {
    fontSize: 12,
    color: COLORS.secondary,
  },
  eventList: {
    padding: 12,
    gap: 8,
  },
  emptyDay: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  emptyDayText: {
    fontSize: 14,
    color: COLORS.secondary,
  },
  eventItem: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  eventBar: {
    width: 4,
  },
  eventBody: {
    flex: 1,
    padding: 12,
    gap: 6,
  },
  eventHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  eventTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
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
  eventMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  typeBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
  },
  typeBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
  },
  timeText: {
    fontSize: 12,
    color: COLORS.secondary,
  },
  locationText: {
    fontSize: 12,
    color: COLORS.secondary,
    flex: 1,
  },
});
