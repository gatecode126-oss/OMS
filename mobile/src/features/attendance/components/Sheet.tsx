import React, { useEffect, useState } from 'react';
import { Keyboard, ScrollView, useWindowDimensions } from 'react-native';
import { BottomSheet } from '../../../shared/components/Overlay';

/** Shared bottom sheet with a scrolling body that stays above the keyboard. */
export const Sheet: React.FC<{ visible: boolean; title: string; onClose: () => void; children: React.ReactNode }> = ({ children, ...props }) => {
  const { height } = useWindowDimensions();
  const [keyboard, setKeyboard] = useState(0);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (e) => setKeyboard(e.endCoordinates.height));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboard(0));
    return () => { show.remove(); hide.remove(); };
  }, []);
  return (
    <BottomSheet {...props} style={{ marginBottom: keyboard }}>
      <ScrollView style={{ maxHeight: (height - keyboard) * 0.6 }} contentContainerStyle={{ gap: 12 }} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
    </BottomSheet>
  );
};
