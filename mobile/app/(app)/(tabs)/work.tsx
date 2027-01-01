/** Work: Tasks, Projects and Report share one screen, so switching only swaps the content. */
import React, { useCallback } from 'react';
import { BackHandler } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { ScreenScaffold, SegmentedTabs } from '../../../src/shared/components/ui';
import { TasksTab } from '../../../src/features/tasks/TasksTab';
import { ProjectsTab } from '../../../src/features/projects/ProjectsTab';
import { ReportTab } from '../../../src/features/reports/ReportTab';

const TABS = [
  { label: 'Tasks', value: 'work' },
  { label: 'Projects', value: 'projects' },
  { label: 'Report', value: 'report' },
];
const BODY: Record<string, React.FC> = { work: TasksTab, projects: ProjectsTab, report: ReportTab };

export default function WorkScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{ tab?: string }>();
  const tab = params.tab && BODY[params.tab] ? params.tab : 'work';
  const Body = BODY[tab];
  const select = useCallback((value: string) => router.setParams({ tab: value }), [router]);

  // Back from Projects or Report returns to Tasks.
  useFocusEffect(
    useCallback(() => {
      if (tab === 'work') return;
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        select('work');
        return true;
      });
      return () => sub.remove();
    }, [tab, select]),
  );

  return (
    <ScreenScaffold title="Work" onBack={tab === 'work' ? undefined : () => select('work')} onRefresh={() => queryClient.refetchQueries({ type: 'active' })}>
      <SegmentedTabs options={TABS} value={tab} onChange={select} />
      <Body />
    </ScreenScaffold>
  );
}
