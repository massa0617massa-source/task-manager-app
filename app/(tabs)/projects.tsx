import { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { useProjects } from '../../src/hooks/useProjects';
import { ProjectCard } from '../../src/components/ProjectCard';
import { COLORS } from '../../src/constants/colors';
import { ProjectStatus } from '../../src/types';

interface FilterOption {
  label: string;
  value: ProjectStatus | 'all';
}

const STATUS_FILTERS: FilterOption[] = [
  { label: '全て', value: 'all' },
  { label: '応募中', value: 'applying' },
  { label: '面談中', value: 'interviewing' },
  { label: '交渉中', value: 'negotiating' },
  { label: '進行中', value: 'active' },
  { label: '完了', value: 'completed' },
  { label: '不採用', value: 'rejected' },
];

export default function ProjectsScreen() {
  const { projects, isLoading, fetchProjects } = useProjects();
  const [activeFilter, setActiveFilter] = useState<ProjectStatus | 'all'>('all');

  useEffect(() => {
    void fetchProjects();
  }, [fetchProjects]);

  const filtered =
    activeFilter === 'all' ? projects : projects.filter((p) => p.status === activeFilter);

  return (
    <View style={styles.container}>
      {/* フィルタタブ */}
      <View style={styles.filterContainer}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={STATUS_FILTERS}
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

      {/* 案件リスト */}
      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <ProjectCard
              project={item}
              onPress={() => router.push(`/project/${item.id}`)}
            />
          )}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptyText}>案件がありません</Text>
              <Text style={styles.emptyHint}>右下の ＋ から追加できます</Text>
            </View>
          }
        />
      )}

      {/* FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push('/project/new')}
        activeOpacity={0.8}
      >
        <Text style={styles.fabText}>＋</Text>
      </TouchableOpacity>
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
  list: {
    padding: 16,
    gap: 10,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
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
});
