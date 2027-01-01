import React from 'react';
import { Tabs } from 'expo-router';

/** The bottom bar is drawn by ScreenScaffold, so pushed screens share it. */
export default function TabsLayout() {
  return <Tabs tabBar={() => null} screenOptions={{ headerShown: false }} />;
}
