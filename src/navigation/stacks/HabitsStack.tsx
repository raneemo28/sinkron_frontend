import React from 'react';
import { Stack, StackScreen } from '../../app/providers';
import HabitList from '../../features/habits/HabitList';
import HabitDetail from '../../features/habits/HabitDetail';
import EditHabit from '../../features/habits/EditHabit';
import ArchivedHabits from '../../features/habits/ArchivedHabits';
import CategoryManager from '../../features/habits/CategoryManager';

const HabitsStack = () => {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <StackScreen name="HabitList" component={HabitList} />
      <StackScreen name="HabitDetail" component={HabitDetail as any} />
      <StackScreen name="EditHabit" component={EditHabit as React.FC} />
      <StackScreen name="ArchivedHabits" component={ArchivedHabits} />
      <StackScreen name="CategoryManager" component={CategoryManager} />
    </Stack>
  );
};

export default HabitsStack;
