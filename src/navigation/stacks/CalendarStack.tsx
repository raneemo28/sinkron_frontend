import React from 'react';
import { Stack, StackScreen } from '../../app/providers';
import Calendar from '../../features/insights/Calendar';

const CalendarStack = () => {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <StackScreen name="CalendarScreen" component={Calendar} />
    </Stack>
  );
};

export default CalendarStack;
