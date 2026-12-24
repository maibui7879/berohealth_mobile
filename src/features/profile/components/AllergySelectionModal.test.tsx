import React from 'react';
import { TextInput } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { nutritionService } from '../../../core/services/nutrition.service';
import { AllergySelectionModal } from './AllergySelectionModal';

jest.mock('../../../core/services/nutrition.service', () => ({
  nutritionService: { searchFoods: jest.fn() },
}));

test('selects catalog foods, adds a custom allergy, and applies the list', async () => {
  const peanut = {
    id: 'peanut',
    food_name_vi: 'Đậu phộng',
    food_name_en: 'Peanut',
    kcal_100g: 0,
    protein_100g: 0,
    carbs_100g: 0,
    fat_100g: 0,
  };
  jest
    .mocked(nutritionService.searchFoods)
    .mockResolvedValueOnce([peanut])
    .mockResolvedValueOnce([]);

  const onApply = jest.fn();
  let renderer!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(
      <AllergySelectionModal
        allergies={['Sữa']}
        onApply={onApply}
        onClose={jest.fn()}
        t={source => source}
        visible
      />,
    );
  });

  await ReactTestRenderer.act(() => {
    renderer.root.findByType(TextInput).props.onChangeText('đậu');
  });
  await ReactTestRenderer.act(
    () => new Promise(resolve => setTimeout(resolve, 300)),
  );
  await ReactTestRenderer.act(() => {
    renderer.root
      .findByProps({ accessibilityLabel: 'Đậu phộng, Chưa chọn' })
      .props.onPress();
  });

  await ReactTestRenderer.act(() => {
    renderer.root.findByType(TextInput).props.onChangeText('phấn hoa');
  });
  await ReactTestRenderer.act(
    () => new Promise(resolve => setTimeout(resolve, 300)),
  );
  await ReactTestRenderer.act(() => {
    renderer.root.findByProps({ accessibilityLabel: 'Thêm phấn hoa' }).props.onPress();
  });
  await ReactTestRenderer.act(() => {
    renderer.root.findByProps({ accessibilityLabel: 'Lưu lựa chọn' }).props.onPress();
  });

  expect(onApply).toHaveBeenCalledWith(['Sữa', 'Đậu phộng', 'phấn hoa']);
  await ReactTestRenderer.act(() => renderer.unmount());
});
