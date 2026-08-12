import React from 'react';
import { Tabs, TabScreen } from '../app/providers';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { AppTabBar } from './AppTabBar';
import HomeStack from './stacks/HomeStack';
import HabitsStack from './stacks/HabitsStack';
import JournalStack from './stacks/JournalStack';
import InsightsStack from './stacks/InsightsStack';
import ProfileStack from './stacks/ProfileStack';
import { useTranslation } from 'react-i18next';

const AppTabs = () => {
  const { t } = useTranslation();
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props: BottomTabBarProps) => <AppTabBar {...props} />}
    >
      <TabScreen name="Home" component={HomeStack} options={{ title: t('navigation.home') }} />
      <TabScreen name="Habits" component={HabitsStack} options={{ title: t('navigation.habits') }} />
      <TabScreen name="Journal" component={JournalStack} options={{ title: t('navigation.journal') }} />
      <TabScreen name="Insights" component={InsightsStack} options={{ title: t('navigation.insights') }} />
      <TabScreen name="Profile" component={ProfileStack} options={{ title: t('navigation.profile') }} />
    </Tabs>
  );
};

export default AppTabs;
