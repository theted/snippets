import { act, renderHook, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from './authContext';
import * as auth from '../utils/auth';

vi.mock('../config', () => ({ API_BASE: '', GOOGLE_AUTH_ENABLED: true, GOOGLE_CLIENT_ID: 'client-id' }));

test('a refused sign-in is reported as an error, not thrown at the button', async () => {
  vi.spyOn(auth, 'getAuthSession').mockResolvedValue({ authEnabled: true, user: null });
  vi.spyOn(auth, 'loginWithGoogleCredential').mockRejectedValue(new Error('Token expired.'));
  const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider });
  await waitFor(() => expect(result.current.isLoading).toBe(false));

  await act(() => expect(result.current.signInWithGoogleCredential('credential')).resolves.toBeUndefined());

  expect(result.current.error).toBe('Token expired.');
  expect(result.current.user).toBeNull();
});
