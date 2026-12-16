import { useState } from 'react';
import {
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { borders, colors, radii, spacing, typography } from './theme';

export interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  helperText?: string;
  error?: string;
  containerStyle?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
}

export function TextField({
  label,
  helperText,
  error,
  accessibilityLabel,
  accessibilityHint,
  containerStyle,
  inputStyle,
  className,
  ...inputProps
}: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const supportingText = error ?? helperText;
  return (
    <View style={[{ gap: spacing.xs }, containerStyle]}>
      {label ? (
        <Text style={[typography.labelLg, { color: colors.text }]}>
          {label}
        </Text>
      ) : null}
      <TextInput
        {...inputProps}
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityHint={accessibilityHint ?? error}
        onFocus={event => {
          setFocused(true);
          inputProps.onFocus?.(event);
        }}
        onBlur={event => {
          setFocused(false);
          inputProps.onBlur?.(event);
        }}
        placeholderTextColor={colors.mutedText}
        className={`${
          className ?? ''
        } min-h-ui-fieldMinHeight px-ui-md py-ui-fieldPaddingVertical`}
        style={[
          typography.bodyMd,
          {
            color: colors.text,
            borderWidth: borders.thin,
            borderRadius: radii.md,
            backgroundColor: colors.surface,
            borderColor: error
              ? colors.danger
              : focused
              ? colors.primary
              : colors.border,
          },
          inputStyle,
        ]}
      />
      {supportingText ? (
        <Text
          accessibilityRole={error ? 'alert' : 'text'}
          style={[
            typography.labelSm,
            { color: error ? colors.danger : colors.mutedText },
          ]}
        >
          {supportingText}
        </Text>
      ) : null}
    </View>
  );
}
