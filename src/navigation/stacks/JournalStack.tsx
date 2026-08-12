import React from 'react';
import { Stack, StackScreen } from '../../app/providers';
import JournalHome from '../../features/journal/JournalHome';
import ConversationScreen from '../../features/journal/ConversationScreen';
import SocraticLoopScreen from '../../features/journal/SocraticLoopScreen';

const JournalStack = () => {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <StackScreen name="JournalHome" component={JournalHome} />
      <StackScreen name="ConversationScreen" component={ConversationScreen} />
      <StackScreen name="SocraticLoopScreen" component={SocraticLoopScreen} />
    </Stack>
  );
};

export default JournalStack;
