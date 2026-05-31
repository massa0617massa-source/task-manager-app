import { Tabs } from 'expo-router';

export default function TabLayout() {
  return (
    <Tabs>
      <Tabs.Screen name="index" options={{ title: 'ホーム' }} />
      <Tabs.Screen name="projects" options={{ title: '案件' }} />
      <Tabs.Screen name="tasks" options={{ title: 'タスク' }} />
      <Tabs.Screen name="schedule" options={{ title: '予定' }} />
      <Tabs.Screen name="inbox" options={{ title: '受信箱' }} />
    </Tabs>
  );
}
