import { useState } from 'react';
import { Text, TextInput, View, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native';
import { colors } from './theme';

export interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  helperText?: string;
  error?: string;
  containerStyle?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
}

export function TextField({ label, helperText, error, accessibilityLabel, accessibilityHint, containerStyle, inputStyle, className, ...inputProps }: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const supportingText = error ?? helperText;
  return (
    <View className="gap-1" style={containerStyle}>
      {label ? <Text className="text-sm font-medium text-[#24312B]">{label}</Text> : null}
      <TextInput
        {...inputProps}
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityHint={accessibilityHint ?? error}
        onFocus={event => { setFocused(true); inputProps.onFocus?.(event); }}
        onBlur={event => { setFocused(false); inputProps.onBlur?.(event); }}
        placeholderTextColor={colors.mutedText}
        className={`${className ?? ''} min-h-[52px] rounded-[12px] border bg-white px-4 py-3 text-base text-[#24312B] ${error ? 'border-[#B42318]' : focused ? 'border-[#226B4D]' : 'border-[#E3E7E3]'}`}
        style={inputStyle}
      />
      {supportingText ? <Text accessibilityRole={error ? 'alert' : 'text'} className={`text-xs ${error ? 'text-[#B42318]' : 'text-[#667085]'}`}>{supportingText}</Text> : null}
    </View>
  );
}
