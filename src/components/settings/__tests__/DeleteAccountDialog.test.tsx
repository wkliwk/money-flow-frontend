import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import DeleteAccountDialog from '../DeleteAccountDialog';

jest.mock('../../../services/api', () => ({
  deleteAccount: jest.fn(),
  loginWithGoogle: jest.fn(),
}));
jest.mock('../../../services/auth', () => ({
  clearSession: jest.fn(),
}));
jest.mock('../../../services/navigation', () => ({
  navigateToLogin: jest.fn(),
}));
jest.mock('@react-oauth/google', () => ({
  GoogleLogin: ({ onSuccess }: { onSuccess: (r: { credential?: string }) => void }) => (
    <button onClick={() => onSuccess({ credential: 'fresh-id-token' })}>Mock Google</button>
  ),
}));

import { deleteAccount, loginWithGoogle } from '../../../services/api';
import { clearSession } from '../../../services/auth';
import { navigateToLogin } from '../../../services/navigation';

const mockedDelete = deleteAccount as jest.Mock;
const mockedLoginGoogle = loginWithGoogle as jest.Mock;

const apiError = (status: number, error: string) => ({ response: { status, data: { error } } });

const renderDialog = () => render(<DeleteAccountDialog open onClose={jest.fn()} />);
const confirmBtn = () => screen.getByRole('button', { name: /delete my account/i });
const typeWord = () =>
  fireEvent.change(screen.getByLabelText(/type delete to confirm/i), { target: { value: 'DELETE' } });

describe('DeleteAccountDialog', () => {
  beforeEach(() => jest.clearAllMocks());

  it('lists what is deleted and keeps confirm disabled until DELETE is typed', () => {
    renderDialog();
    expect(screen.getByText(/permanently removes all your data/i)).toBeInTheDocument();
    expect(confirmBtn()).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/type delete to confirm/i), { target: { value: 'delete' } });
    expect(confirmBtn()).toBeDisabled();
    typeWord();
    expect(confirmBtn()).toBeEnabled();
  });

  it('sends the password, clears the session and goes to login on success', async () => {
    mockedDelete.mockResolvedValue(undefined);
    renderDialog();
    fireEvent.change(screen.getByLabelText(/^password/i), { target: { value: 'hunter2hunter2' } });
    typeWord();
    fireEvent.click(confirmBtn());
    await waitFor(() => expect(navigateToLogin).toHaveBeenCalled());
    expect(mockedDelete).toHaveBeenCalledTimes(1);
    expect(mockedDelete).toHaveBeenCalledWith('hunter2hunter2');
    expect(clearSession).toHaveBeenCalled();
  });

  it('sends no password when the field is empty (OAuth user)', async () => {
    mockedDelete.mockResolvedValue(undefined);
    renderDialog();
    typeWord();
    fireEvent.click(confirmBtn());
    await waitFor(() => expect(mockedDelete).toHaveBeenCalledWith(undefined));
  });

  it('asks for a fresh Google sign-in on 401 recent login required, then retries once', async () => {
    mockedDelete
      .mockRejectedValueOnce(apiError(401, 'recent login required'))
      .mockResolvedValueOnce(undefined);
    mockedLoginGoogle.mockResolvedValue(undefined);
    renderDialog();
    typeWord();
    fireEvent.click(confirmBtn());
    expect(await screen.findByText(/sign in again/i)).toBeInTheDocument();
    expect(clearSession).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Mock Google'));
    await waitFor(() => expect(navigateToLogin).toHaveBeenCalled());
    expect(mockedLoginGoogle).toHaveBeenCalledWith('fresh-id-token');
    expect(mockedDelete).toHaveBeenCalledTimes(2);
    expect(clearSession).toHaveBeenCalled();
  });

  it('shows an error and keeps the session on wrong password', async () => {
    mockedDelete.mockRejectedValue(apiError(401, 'Incorrect password'));
    renderDialog();
    fireEvent.change(screen.getByLabelText(/^password/i), { target: { value: 'wrongwrong' } });
    typeWord();
    fireEvent.click(confirmBtn());
    expect(await screen.findByText(/incorrect password/i)).toBeInTheDocument();
    expect(clearSession).not.toHaveBeenCalled();
    expect(navigateToLogin).not.toHaveBeenCalled();
  });

  it('shows retry text and keeps the session on server error', async () => {
    mockedDelete.mockRejectedValue(apiError(500, 'Account deletion failed'));
    renderDialog();
    typeWord();
    fireEvent.click(confirmBtn());
    expect(await screen.findByText(/try again/i)).toBeInTheDocument();
    expect(clearSession).not.toHaveBeenCalled();
    expect(confirmBtn()).toBeEnabled();
  });
});
