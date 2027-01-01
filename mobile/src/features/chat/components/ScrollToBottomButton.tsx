import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Icon } from '../../../shared/components/Icon';
import useTheme from '../../../shared/hooks/useTheme';
import { palette } from '../../../shared/theme/tokens';

interface ScrollToBottomButtonProps {
  onPress: () => void;
  visible: boolean;
  unreadCount?: number;
}

export const ScrollToBottomButton: React.FC<ScrollToBottomButtonProps> = ({ onPress, visible, unreadCount }) => {
  const { colors, shadows } = useTheme();
  if (!visible) return null;
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.button,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          shadowColor: colors.primary,
        },
        shadows.medium,
      ]}
    >
      <Icon name="arrow-down" size={20} color={colors.primary} />
      {!!unreadCount && unreadCount > 0 && (
        <View style={[styles.badge, { backgroundColor: colors.danger }]}>
          <Text style={styles.badgeText}>{unreadCount}</Text>
        </View>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    bottom: 90,
    right: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 0.5,
    zIndex: 10,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: palette.red,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    color: palette.white,
    fontSize: 9,
    fontWeight: 'bold',
  },
});

export default ScrollToBottomButton;
