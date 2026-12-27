import axiosInstance from '../../axiosInstance';
import { changePassword } from '../api';
import { getToken, setToken, clearToken } from '../auth';

jest.mock('../../axiosInstance', () => ({
  __esModule: true,
  default: { patch: jest.fn(), post: jest.fn(), get: jest.fn(), delete: jest.fn() },
}));

describe('changePassword', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    clearToken();
  });

  it('patches /api/users/password and stores the returned token', async () => {
    setToken('old');
    (axiosInstance.patch as jest.Mock).mockResolvedValue({ data: { message: 'Password updated', token: 'new-token' } });
    await changePassword('oldpassword', 'newpassword1');
    expect(axiosInstance.patch).toHaveBeenCalledWith('/api/users/password', {
      currentPassword: 'oldpassword',
      newPassword: 'newpassword1',
    });
    expect(getToken()).toBe('new-token');
  });

  it('keeps the old token if the response has none', async () => {
    setToken('old');
    (axiosInstance.patch as jest.Mock).mockResolvedValue({ data: { message: 'Password updated' } });
    await changePassword('oldpassword', 'newpassword1');
    expect(getToken()).toBe('old');
  });
});
