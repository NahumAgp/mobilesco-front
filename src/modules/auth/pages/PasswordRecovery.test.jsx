import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

const auth = vi.hoisted(() => ({
  requestPasswordRecovery: vi.fn(),
  resetPassword: vi.fn(),
  verifyRecoveryWithGoogle: vi.fn()
}));

vi.mock('../services/authService', () => auth);
vi.mock('../components/GoogleSignIn.jsx', () => ({
  default: ({ onCredential, onError }) => (
    <button type="button" onClick={() => onCredential('credencial').catch((error) => onError(error.message))}>Google</button>
  )
}));

import PasswordRecovery from './PasswordRecovery';

const abrir = (url = '/recuperar-contrasena') =>
  render(<MemoryRouter initialEntries={[url]}><PasswordRecovery /></MemoryRouter>);

describe('PasswordRecovery', () => {
  beforeEach(() => vi.clearAllMocks());

  it('con Google pasa directo a la contrasena nueva', async () => {
    const user = userEvent.setup();
    auth.verifyRecoveryWithGoogle.mockResolvedValue({ token: 'T1', email: 'ana@mobilesco.test' });
    auth.resetPassword.mockResolvedValue(null);
    abrir();

    await user.click(screen.getByRole('button', { name: 'Google' }));
    expect(await screen.findByText('ana@mobilesco.test')).toBeInTheDocument();
    await user.type(screen.getByLabelText('Nueva contraseña'), 'nueva12345');
    await user.type(screen.getByLabelText('Confirmar contraseña'), 'nueva12345');
    await user.click(screen.getByRole('button', { name: 'Guardar contraseña' }));

    expect(await screen.findByText(/Contraseña actualizada/)).toBeInTheDocument();
    expect(auth.resetPassword).toHaveBeenCalledWith('T1', 'nueva12345');
    expect(screen.queryByLabelText('Nueva contraseña')).not.toBeInTheDocument();
  });

  it('muestra el motivo si Google no corresponde a una cuenta', async () => {
    const user = userEvent.setup();
    auth.verifyRecoveryWithGoogle.mockRejectedValue(new Error('No hay una cuenta con ese correo'));
    abrir();
    await user.click(screen.getByRole('button', { name: 'Google' }));
    expect(await screen.findByText('No hay una cuenta con ese correo')).toBeInTheDocument();
    expect(screen.getByLabelText('Correo de la cuenta')).toBeInTheDocument();
  });

  it('por correo no revela si la cuenta existe', async () => {
    const user = userEvent.setup();
    auth.requestPasswordRecovery.mockResolvedValue(null);
    abrir();
    await user.type(screen.getByLabelText('Correo de la cuenta'), 'ana@mobilesco.test');
    await user.click(screen.getByRole('button', { name: 'Enviar enlace por correo' }));
    expect(await screen.findByText(/Si existe una cuenta activa/)).toBeInTheDocument();
  });
});
