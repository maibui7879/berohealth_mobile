import { View } from 'react-native';
import { ChangePasswordSection } from '../components/ChangePasswordSection';

export function ChangePasswordScreen({ onChanged }: { onChanged: () => void }) {
  return (
    <View className="flex-1 px-4 pt-2">
      <ChangePasswordSection onChanged={onChanged} />
    </View>
  );
}
