import React from 'react';
import { Stack, StackScreen } from '../../app/providers';
import HomeDashboard from '../../features/home/HomeDashboard';
import DashboardRings from '../../features/insights/DashboardRings';
import AIDebugScreen from '../../features/home/AIDebugScreen';

const HomeStack = () => {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <StackScreen name="HomeDashboard" component={HomeDashboard} />
      <StackScreen name="DashboardRings" component={DashboardRings} />
      <StackScreen name="AIDebug" component={AIDebugScreen} />
    </Stack>
  );
};

export default HomeStack;
