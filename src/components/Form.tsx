import type { PropsWithChildren } from 'react';
import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from 'react-native';
import { colors, spacing, typography } from './theme';

export interface FormProps extends PropsWithChildren<Omit<ViewProps, 'style'>> {
  gap?: number;
  style?: StyleProp<ViewStyle>;
}

export function Form({
  children,
  gap = spacing.md,
  style,
  ...viewProps
}: FormProps) {
  return (
    <View {...viewProps} style={[styles.form, { gap }, style]}>
      {children}
    </View>
  );
}

export interface FormSectionProps
  extends PropsWithChildren<Omit<ViewProps, 'style'>> {
  title?: string;
  description?: string;
  style?: StyleProp<ViewStyle>;
}

export function FormSection({
  title,
  description,
  children,
  style,
  ...viewProps
}: FormSectionProps) {
  return (
    <View {...viewProps} style={[styles.section, style]}>
      {title ? <Text style={styles.title}>{title}</Text> : null}
      {description ? (
        <Text style={styles.description}>{description}</Text>
      ) : null}
      <View style={styles.fields}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: spacing.md,
  },
  section: {
    gap: spacing.sm,
  },
  title: {
    color: colors.text,
    ...typography.titleMd,
  },
  description: {
    color: colors.mutedText,
    ...typography.bodyMd,
  },
  fields: {
    gap: spacing.md,
  },
});
