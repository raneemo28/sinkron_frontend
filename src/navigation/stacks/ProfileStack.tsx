import React from 'react';
import { Stack, StackScreen } from '../../app/providers';
import Profile from '../../features/profile/Profile';
import AccountSettings from '../../features/profile/AccountSettings';
import Notifications from '../../features/profile/Notifications';
import Privacy from '../../features/profile/Privacy';
import Appearance from '../../features/profile/Appearance';

const ProfileStack = () => {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <StackScreen name="ProfileHome" component={Profile} />
      <StackScreen name="AccountSettingsScreen" component={AccountSettings} />
      <StackScreen name="NotificationsScreen" component={Notifications} />
      <StackScreen name="PrivacyScreen" component={Privacy} />
      <StackScreen name="AppearanceScreen" component={Appearance} />
    </Stack>
  );
};

export default ProfileStack;
