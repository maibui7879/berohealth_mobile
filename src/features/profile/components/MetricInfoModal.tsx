import { AppModal } from '../../../components';
import { colors, radii, spacing, typography } from '../../../components/theme';
import type { UserProfile } from '../../../core/services';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { ACTIVITY_FACTORS, BMR_FORMULAS, useMetricInfo, type MetricInfoType } from '../hooks/useMetricInfo';
import type { BmrFormula } from '../../../core/services';

function ReferenceRow({ left, right, highlight = false }: { left: string; right: string; highlight?: boolean }) {
  return (
    <View style={{ minHeight: 42, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm, backgroundColor: highlight ? colors.primaryTint : colors.surface }}>
      <Text style={{ ...typography.bodyMd, color: highlight ? colors.primary : colors.text, flex: 1, fontWeight: highlight ? '600' : '400' }}>{left}</Text>
      <Text style={{ ...typography.labelLg, color: highlight ? colors.primary : colors.text }}>{right}</Text>
    </View>
  );
}

function ReferenceCard({ children }: { children: ReactNode }) {
  return <View style={{ overflow: 'hidden', borderWidth: 1, borderColor: colors.border, borderRadius: radii.md, backgroundColor: colors.surface }}>{children}</View>;
}

export function MetricInfoModal({ metric, profile, onClose, onSelectFormula, savingFormula }: { metric: MetricInfoType; profile?: UserProfile | null; onClose: () => void; onSelectFormula: (formula: BmrFormula) => void; savingFormula: BmrFormula | null }) {
  const { value, activeBmrFormula, activityLevel } = useMetricInfo(metric, profile);

  return (
    <AppModal
      onRequestClose={onClose}
      title={metric ? `Hiểu về ${metric}` : 'Giải thích chỉ số'}
      description={metric === 'BMI'
        ? 'BMI = cân nặng (kg) ÷ chiều cao² (m). Chỉ số giúp tham khảo mối tương quan giữa cân nặng và chiều cao.'
        : metric === 'BMR'
          ? 'BMR là năng lượng cơ thể cần khi nghỉ ngơi để duy trì các hoạt động cơ bản như hô hấp và tuần hoàn.'
          : 'TDEE là tổng năng lượng ước tính cơ thể tiêu hao trong một ngày, gồm BMR và mức vận động.'}
      visible={metric !== null}
    >
      <View style={{ gap: spacing.md, paddingBottom: spacing.xs }}>
        <View style={{ alignItems: 'center', borderRadius: radii.lg, backgroundColor: colors.primaryTint, padding: spacing.md }}>
          <Text style={{ ...typography.labelSm, color: colors.mutedText }}>Giá trị hiện tại</Text>
          <Text style={{ ...typography.headlineLg, color: colors.primary, marginTop: spacing.xs, textAlign: 'center' }}>{value}</Text>
        </View>

        {metric === 'BMI' ? <>
          <View style={{ gap: spacing.xs }}>
            <Text style={{ ...typography.titleMd, color: colors.text }}>Mức tham chiếu BMI</Text>
            <Text style={{ ...typography.bodySm, color: colors.mutedText }}>Mốc tham khảo cho người trưởng thành theo phân loại WHO.</Text>
          </View>
          <ReferenceCard>
            <ReferenceRow left="Mức độ" right="Chỉ số BMI" highlight />
            <ReferenceRow left="Thiếu cân" right="< 18,5" highlight={profile?.bmi != null && profile.bmi < 18.5} />
            <ReferenceRow left="Bình thường" right="18,5 – 24,9" highlight={profile?.bmi != null && profile.bmi >= 18.5 && profile.bmi < 25} />
            <ReferenceRow left="Thừa cân" right="25,0 – 29,9" highlight={profile?.bmi != null && profile.bmi >= 25 && profile.bmi < 30} />
            <ReferenceRow left="Béo phì" right="≥ 30,0" highlight={profile?.bmi != null && profile.bmi >= 30} />
          </ReferenceCard>
          <Text style={{ ...typography.bodySm, color: colors.mutedText }}>BMI chỉ mang tính tham khảo, không đánh giá trực tiếp thành phần cơ thể và không thay thế tư vấn y tế.</Text>
        </> : null}

        {metric === 'BMR' ? <>
          <View style={{ gap: spacing.xs }}>
            <Text style={{ ...typography.titleMd, color: colors.text }}>Chọn cách tính BMR</Text>
            <Text style={{ ...typography.bodySm, color: colors.mutedText }}>kg = cân nặng, cm = chiều cao. Thay số của bạn vào công thức; kết quả là kcal/ngày.</Text>
          </View>
          {BMR_FORMULAS.map(formula => {
            const selected = activeBmrFormula === formula.id;
            return (
              <Pressable key={formula.id} accessibilityRole="radio" accessibilityState={{ selected, disabled: savingFormula !== null }} disabled={savingFormula !== null} onPress={() => onSelectFormula(formula.id)} style={{ gap: spacing.xs, borderWidth: 1, borderColor: selected ? colors.primary : colors.border, borderRadius: radii.md, backgroundColor: selected ? colors.primaryTint : colors.surface, padding: spacing.md }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
                  <Text style={{ ...typography.labelLg, color: colors.text, flexShrink: 1 }}>{formula.name}</Text>
                  {savingFormula === formula.id ? <ActivityIndicator color={colors.primary} /> : selected ? <Text style={{ ...typography.labelSm, color: colors.primary }}>Đang dùng</Text> : null}
                </View>
                <Text style={{ ...typography.bodySm, color: colors.text }}>{formula.description}</Text>
              </Pressable>
            );
          })}
          <Text style={{ ...typography.bodySm, color: colors.mutedText }}>Tuổi tính theo hồ sơ. Mỗi công thức có thể cho ra kết quả khác nhau.</Text>
        </> : null}

        {metric === 'TDEE' ? <>
          <View style={{ borderRadius: radii.md, backgroundColor: colors.primaryTint, padding: spacing.md }}>
            <Text style={{ ...typography.labelLg, color: colors.primary }}>TDEE = BMR × AF</Text>
            <Text style={{ ...typography.bodySm, color: colors.text, marginTop: spacing.xs }}>AF là hệ số vận động, dựa trên mức vận động bạn chọn trong hồ sơ.</Text>
          </View>
          <Text style={{ ...typography.titleMd, color: colors.text }}>Mức vận động tham khảo</Text>
          <ReferenceCard>
            {ACTIVITY_FACTORS.map(level => (
              <ReferenceRow key={level.id} left={`${level.name}  ·  ${level.detail}`} right={level.factor} highlight={activityLevel === level.id} />
            ))}
          </ReferenceCard>
          <Text style={{ ...typography.bodySm, color: colors.mutedText }}>TDEE là mức ước tính để tham khảo khi điều chỉnh lượng ăn và mục tiêu vận động.</Text>
        </> : null}
      </View>
    </AppModal>
  );
}
