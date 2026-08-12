import React from 'react';
import { Stack, StackScreen } from '../../app/providers';
import Badges from '../../features/insights/Badges';

const BadgesStack = () => {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <StackScreen name="Badges" component={Badges} />
    </Stack>
  );
};

export default BadgesStack;
