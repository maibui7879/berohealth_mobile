import { localProfileService } from './local-profile.service';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

beforeEach(async () => {
  await localProfileService.set('user-1', {
    full_name: 'Older local profile',
  });
  await localProfileService.set('user-2', {
    full_name: 'Another account',
  });
});

test('stores local profile overrides separately for each account', async () => {
  await localProfileService.set('user-1', {
    full_name: 'Updated locally',
    height_cm: 170,
  });

  await expect(localProfileService.get('user-1')).resolves.toEqual({
    full_name: 'Updated locally',
    height_cm: 170,
  });
  await expect(localProfileService.get('user-2')).resolves.toEqual({
    full_name: 'Another account',
  });
});
