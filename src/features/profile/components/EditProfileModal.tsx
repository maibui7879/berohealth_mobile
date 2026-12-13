import { AppModal, Button, TextField } from '../../../components';
import { Pressable, Text, View } from 'react-native';
import type { LocalProfile } from '../services/local-profile.service';

type Translate = (source: string) => string;

const choices = {
  gender: ['FEMALE', 'MALE', 'OTHER'],
  goal_type: ['LOSE_WEIGHT', 'MAINTAIN', 'GAIN_MUSCLE'],
  diet_type: ['STANDARD', 'VEGAN', 'VEGETARIAN', 'KETO', 'PALEO', 'HALAL'],
  activity_level: ['SEDENTARY', 'LIGHT', 'MODERATE', 'ACTIVE'],
} as const;

export type ProfileEditSection = 'personal' | 'goals' | 'health';

export function EditProfileModal({
  visible,
  section,
  draft,
  allergyDraft,
  onClose,
  onSave,
  onChange,
  onAllergiesChange,
  profileLabel,
  t,
}: {
  visible: boolean;
  section: ProfileEditSection;
  draft: LocalProfile;
  allergyDraft: string;
  onClose: () => void;
  onSave: () => void;
  onChange: <K extends keyof LocalProfile>(key: K, value: LocalProfile[K]) => void;
  onAllergiesChange: (value: string) => void;
  profileLabel: (value: string | undefined, t: Translate) => string;
  t: Translate;
}) {
  const choiceGroup = <K extends keyof typeof choices>(label: string, key: K) => (
    <View className="gap-2">
      <Text className="text-sm font-medium text-[#24312B]">{t(label)}</Text>
      <View className="flex-row flex-wrap gap-2">
        {choices[key].map(value => {
          const selected = draft[key] === value;
          return (
            <Pressable
              key={value}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => onChange(key, value as LocalProfile[K])}
              className={`min-h-10 justify-center rounded-xl px-4 ${selected ? 'bg-[#226B4D]' : 'bg-[#EEF6F0]'}`}>
              <Text className={`text-sm font-semibold ${selected ? 'text-white' : 'text-[#226B4D]'}`}>
                {profileLabel(value, t)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  return (
    <AppModal
      description={t('Chỉ chỉnh sửa nhóm thông tin bạn đang cần cập nhật.')}
      footer={<View className="flex-row gap-2"><Button className="flex-1" onPress={onClose} variant="outline">{t('Hủy')}</Button><Button className="flex-1" onPress={onSave}>{t('Lưu thay đổi')}</Button></View>}
      onRequestClose={onClose}
      title={t(section === 'personal' ? 'Thông tin cá nhân' : section === 'goals' ? 'Mục tiêu & lối sống' : 'Sức khỏe')}
      visible={visible}>
      {section === 'personal' ? <>
        <TextField label={t('Tên hiển thị')} placeholder={t('Nhập tên hiển thị')} value={draft.full_name ?? ''} onChangeText={value => onChange('full_name', value)} />
        <TextField label={t('Ngày sinh')} placeholder="YYYY-MM-DD" value={draft.date_of_birth ?? ''} onChangeText={value => onChange('date_of_birth', value)} />
        {choiceGroup('Giới tính', 'gender')}
        <View className="flex-row gap-2">
          <TextField containerStyle={{ flex: 1 }} keyboardType="decimal-pad" label={t('Chiều cao')} placeholder="cm" value={draft.height_cm == null ? '' : String(draft.height_cm)} onChangeText={value => onChange('height_cm', value === '' ? undefined : Number(value.replace(',', '.')))} />
          <TextField containerStyle={{ flex: 1 }} keyboardType="decimal-pad" label={t('Cân nặng')} placeholder="kg" value={draft.current_weight_kg == null ? '' : String(draft.current_weight_kg)} onChangeText={value => onChange('current_weight_kg', value === '' ? undefined : Number(value.replace(',', '.')))} />
        </View>
      </> : null}
      {section === 'goals' ? <>
        {choiceGroup('Mục tiêu', 'goal_type')}
        {choiceGroup('Chế độ ăn', 'diet_type')}
        {choiceGroup('Mức độ vận động', 'activity_level')}
      </> : null}
      {section === 'health' ? <>
        <TextField label={t('Dị ứng')} helperText={t('Nhập nhiều mục, cách nhau bằng dấu phẩy')} value={allergyDraft} onChangeText={onAllergiesChange} placeholder={t('Ví dụ: đậu phộng, sữa')} />
        <TextField label={t('Nhóm máu')} value={draft.blood_type ?? ''} onChangeText={value => onChange('blood_type', value)} placeholder="A+, O+, ..." />
        <TextField label={t('Nghề nghiệp')} placeholder={t('Ví dụ: Nhân viên văn phòng')} value={draft.occupation ?? ''} onChangeText={value => onChange('occupation', value)} />
        <TextField label={t('Thói quen vận động')} placeholder={t('Ví dụ: Đi bộ 30 phút mỗi ngày')} value={draft.activity_habits ?? ''} onChangeText={value => onChange('activity_habits', value)} multiline className="min-h-[88px]" />
        <TextField label={t('Tình trạng sức khỏe')} placeholder={t('Ví dụ: đau dạ dày, hen suyễn')} helperText={t('Nhập nhiều mục, cách nhau bằng dấu phẩy')} value={(draft.medical_conditions ?? []).join(', ')} onChangeText={value => onChange('medical_conditions', value.split(',').map(item => item.trim()).filter(Boolean))} multiline className="min-h-[88px]" />
      </> : null}
    </AppModal>
  );
}
