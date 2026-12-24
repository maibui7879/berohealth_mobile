import React from 'react';
import { TextInput } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { WaterEntryModal } from './WaterEntryModal';

describe('WaterEntryModal', () => {
  it('submits the selected beverage and entered volume', async () => {
    const onSubmit = jest.fn();
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await ReactTestRenderer.act(() => {
      renderer = ReactTestRenderer.create(
        <WaterEntryModal
          error={null}
          onClearError={jest.fn()}
          onClose={jest.fn()}
          onSubmit={onSubmit}
          saving={false}
          visible
        />,
      );
    });

    await ReactTestRenderer.act(() => {
      renderer.root.findByProps({ accessibilityLabel: 'Loại đồ uống: Nước lọc' }).props.onPress();
    });
    const coffeeOption = renderer.root.findByProps({ accessibilityLabel: 'Cà phê' });
    await ReactTestRenderer.act(() => coffeeOption.props.onPress());
    await ReactTestRenderer.act(() => renderer.root.findByType(TextInput).props.onChangeText('350'));
    await ReactTestRenderer.act(() => renderer.root.findByProps({ accessibilityLabel: 'Ghi nhận' }).props.onPress());

    expect(onSubmit).toHaveBeenCalledWith('COFFEE', 350);
    await ReactTestRenderer.act(() => renderer.unmount());
  });

  it('does not submit an empty volume', async () => {
    const onSubmit = jest.fn();
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await ReactTestRenderer.act(() => {
      renderer = ReactTestRenderer.create(
        <WaterEntryModal
          error={null}
          onClearError={jest.fn()}
          onClose={jest.fn()}
          onSubmit={onSubmit}
          saving={false}
          visible
        />,
      );
    });

    await ReactTestRenderer.act(() => renderer.root.findByProps({ accessibilityLabel: 'Ghi nhận' }).props.onPress());

    expect(onSubmit).not.toHaveBeenCalled();
    expect(JSON.stringify(renderer.toJSON())).toContain('Nhập lượng đồ uống từ 1 đến 10.000 ml.');
    await ReactTestRenderer.act(() => renderer.unmount());
  });
});
