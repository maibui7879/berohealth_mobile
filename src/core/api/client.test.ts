jest.mock('react-native-config', () => ({
  API_BASE_URL: 'https://api.test.local',
}));

import {
  api,
  clearAuthTokens,
  saveAuthTokens,
} from './client';

const response = (status: number, body: unknown) =>
  ({
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => 'application/json' },
    json: async () => body,
    text: async () => JSON.stringify(body),
  }) as unknown as Response;

describe('api client', () => {
  const fetchMock = jest.fn();

  beforeEach(async () => {
    fetchMock.mockReset();
    globalThis.fetch = fetchMock;
    await clearAuthTokens();
  });

  it('unwraps the backend data envelope and sends the access token', async () => {
    await saveAuthTokens({
      access_token: 'access-1',
      refresh_token: 'refresh-1',
      user_id: 'user-1',
    });
    fetchMock.mockResolvedValueOnce(response(200, { data: { id: 'user-1' } }));

    await expect(api.get<{ id: string }>('/users/me')).resolves.toEqual({
      id: 'user-1',
    });
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.test.local/users/me',
      expect.objectContaining({
        method: 'GET',
        headers: { Authorization: 'Bearer access-1' },
      }),
    );
  });

  it('refreshes once after a 401 and retries the request', async () => {
    await saveAuthTokens({
      access_token: 'expired',
      refresh_token: 'refresh-1',
      user_id: 'user-1',
    });
    fetchMock
      .mockResolvedValueOnce(response(401, { message: 'expired' }))
      .mockResolvedValueOnce(
        response(200, {
          data: {
            access_token: 'access-2',
            refresh_token: 'refresh-2',
            user_id: 'user-1',
          },
        }),
      )
      .mockResolvedValueOnce(response(200, { data: { ok: true } }));

    await expect(api.get<{ ok: boolean }>('/protected')).resolves.toEqual({
      ok: true,
    });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('throws ApiError for a failed request', async () => {
    fetchMock.mockResolvedValueOnce(response(422, { message: 'Invalid input' }));

    await expect(api.post('/users', {})).rejects.toMatchObject({
      name: 'ApiError',
      statusCode: 422,
      message: 'Invalid input',
    });
  });
});
