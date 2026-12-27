import React, { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  Typography,
} from '@mui/material';
import { GoogleLogin } from '@react-oauth/google';
import { deleteAccount, loginWithGoogle } from '../../services/api';
import { clearSession } from '../../services/auth';
import { navigateToLogin } from '../../services/navigation';
import { getErrorMessage, getErrorStatus, isRecentLoginRequired } from '../../utils/authErrors';

interface Props {
  open: boolean;
  onClose: () => void;
}

const CONFIRM_WORD = 'DELETE';

const deletionErrorMessage = (err: unknown): string => {
  if (getErrorStatus(err) === 401 && getErrorMessage(err) === 'Incorrect password') {
    return 'Incorrect password. Please try again.';
  }
  return 'We could not delete your account. Your account has not been changed. Please try again.';
};

const DeleteAccountDialog: React.FC<Props> = ({ open, onClose }) => {
  const [password, setPassword] = useState('');
  const [confirmText, setConfirmText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [needsReauth, setNeedsReauth] = useState(false);

  const finish = () => {
    clearSession();
    navigateToLogin();
  };

  const attemptDelete = async (): Promise<boolean> => {
    try {
      await deleteAccount(password || undefined);
      finish();
      return true;
    } catch (err: unknown) {
      if (isRecentLoginRequired(err)) {
        setNeedsReauth(true);
        setError('');
      } else {
        setError(deletionErrorMessage(err));
      }
      return false;
    }
  };

  const handleConfirm = async () => {
    if (confirmText !== CONFIRM_WORD) return;
    setLoading(true);
    setError('');
    await attemptDelete();
    setLoading(false);
  };

  const handleReauth = async (credentialResponse: { credential?: string }) => {
    if (!credentialResponse.credential) {
      setError('Google sign-in failed. Please try again.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await loginWithGoogle(credentialResponse.credential);
    } catch {
      setError('Google sign-in failed. Please try again.');
      setLoading(false);
      return;
    }
    setNeedsReauth(false);
    // Retry exactly once with the fresh token; a second recent-login failure is shown as a plain error.
    try {
      await deleteAccount(password || undefined);
      finish();
    } catch (err: unknown) {
      setError(deletionErrorMessage(err));
    }
    setLoading(false);
  };

  const handleClose = () => {
    if (loading) return;
    setPassword('');
    setConfirmText('');
    setError('');
    setNeedsReauth(false);
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="xs" aria-labelledby="delete-account-title">
      <DialogTitle id="delete-account-title">Delete Account</DialogTitle>
      <DialogContent>
        <Typography sx={{ mb: 1.5 }}>
          This permanently removes all your data from our servers, including your transactions, accounts, goals,
          recurring items, tags, contacts and friendships. This action cannot be undone.
        </Typography>
        {needsReauth ? (
          <Box>
            <Alert severity="info" sx={{ mb: 2 }}>
              For your security, please sign in again to confirm. Sign in again with Google, then your account will be
              deleted.
            </Alert>
            <Box sx={{ display: 'flex', justifyContent: 'center' }}>
              <GoogleLogin
                onSuccess={handleReauth}
                onError={() => setError('Google sign-in was cancelled or failed.')}
                text="continue_with"
              />
            </Box>
          </Box>
        ) : (
          <>
            <TextField
              fullWidth
              size="small"
              type="password"
              label="Password"
              helperText="Leave empty if you sign in with Google or Apple."
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              sx={{ mb: 2 }}
            />
            <Typography sx={{ mb: 1, fontSize: '0.85rem', color: 'text.secondary' }}>
              Type <strong>{CONFIRM_WORD}</strong> to confirm:
            </Typography>
            <TextField
              fullWidth
              size="small"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder={CONFIRM_WORD}
              inputProps={{ 'aria-label': `Type ${CONFIRM_WORD} to confirm` }}
            />
          </>
        )}
        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} disabled={loading}>Cancel</Button>
        {!needsReauth && (
          <Button
            color="error"
            variant="contained"
            onClick={handleConfirm}
            disabled={confirmText !== CONFIRM_WORD || loading}
          >
            {loading ? 'Deleting…' : 'Delete my account'}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default DeleteAccountDialog;
