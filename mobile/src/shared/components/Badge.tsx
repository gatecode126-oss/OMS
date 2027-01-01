/**
 * @file Badge.tsx
 * @description Design system indicator and label components (Badge, Chip, Tag, StatusBadge).
 */

import React from 'react';
import { View, Text, StyleSheet, Pressable, ViewStyle } from 'react-native';
import useTheme from '../hooks/useTheme';
import { Icon, IconName } from './Icon';
import { palette } from '../theme/tokens';

interface BadgeProps {
  content?: string | number;
  style?: ViewStyle;
}

export const Badge: React.FC<BadgeProps> = ({ content, style }) => {
  const { colors, radius, typography } = useTheme();

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: colors.danger,
          borderRadius: radius.circular,
          minWidth: 18,
          height: 18,
          paddingHorizontal: 4,
        },
        style,
      ]}
    >
      {content !== undefined && (
        <Text
          style={{
            color: palette.white,
            fontSize: typography.sizes.label,
            fontFamily: typography.fonts.bold,
            lineHeight: 14,
          }}
        >
          {content}
        </Text>
      )}
    </View>
  );
};

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: IconName;
  style?: ViewStyle;
}

export const Chip: React.FC<ChipProps> = ({
  label,
  selected = false,
  onPress,
  icon,
  style,
}) => {
  const { colors, spacing, radius, typography } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={[
        styles.chip,
        {
          borderRadius: radius.circular,
          backgroundColor: selected ? colors.primary : colors.neutralLight,
          paddingVertical: spacing.xs + 2,
          paddingHorizontal: spacing.md,
        },
        style,
      ]}
    >
      {icon && (
        <Icon
          name={icon}
          size={14}
          color={selected ? palette.white : colors.text}
          style={{ marginRight: spacing.xs }}
        />
      )}
      <Text
        style={{
          fontSize: typography.sizes.caption,
          fontFamily: selected ? typography.fonts.semibold : typography.fonts.regular,
          color: selected ? palette.white : colors.text,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
};

interface TagProps {
  label: string;
  intent?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  variant?: 'solid' | 'subtle';
  style?: ViewStyle;
}

export const Tag: React.FC<TagProps> = ({
  label,
  intent = 'neutral',
  variant = 'subtle',
  style,
}) => {
  const { colors, spacing, radius, typography } = useTheme();

  const intentColor = colors[intent];
  // Pastel fills carry ink text in both themes.
  const pastel = { primary: palette.sky, secondary: palette.sky, info: palette.sky, success: palette.green, warning: palette.yellow, danger: palette.pink, neutral: colors.neutralLight }[intent];
  const bg = variant === 'solid' ? intentColor : pastel;
  const text = variant === 'solid' ? palette.white : intent === 'neutral' ? colors.text : palette.ink;

  return (
    <View
      style={[
        styles.tag,
        {
          backgroundColor: bg,
          borderRadius: radius.circular,
          paddingVertical: 4,
          paddingHorizontal: spacing.sm,
        },
        style,
      ]}
    >
      <Text
        style={{
          fontSize: typography.sizes.label,
          fontFamily: typography.fonts.semibold,
          color: text,
        }}
      >
        {label}
      </Text>
    </View>
  );
};

interface StatusBadgeProps {
  status: 'Active' | 'Suspended' | 'Pending' | 'On Leave' | 'Completed' | 'In Progress' | 'Cancelled';
  style?: ViewStyle;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, style }) => {
  const getTagProps = (): { label: string; intent: TagProps['intent'] } => {
    switch (status) {
      case 'Active':
      case 'Completed':
        return { label: status, intent: 'success' };
      case 'Suspended':
      case 'Cancelled':
        return { label: status, intent: 'danger' };
      case 'On Leave':
      case 'In Progress':
        return { label: status, intent: 'warning' };
      case 'Pending':
      default:
        return { label: status, intent: 'info' };
    }
  };

  const { label, intent } = getTagProps();

  return <Tag label={label} intent={intent} style={style} />;
};

const styles = StyleSheet.create({
  badge: {
    justifyContent: 'center',
    alignItems: 'center',
    position: 'absolute',
    top: -2,
    right: -2,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  tag: {
    alignSelf: 'flex-start',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
