import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

const auth = vi.hoisted(() => ({
  getInvitation: vi.fn(),
  registerWithInvitation: vi.fn(),
  loginWithGoogle: vi.fn(),
  getCurrentUser: vi.fn()
}));

vi.mock('../services/authService', () => auth);

import Register from './Register';

const abrir = (url) => render(<MemoryRouter initialEntries={[url]}><Register /></MemoryRouter>);

describe('Register', () => {
  beforeEach(() => vi.clearAllMocks());

  it('con el enlace toma el correo de la invitacion y solo pide contrasena', async () => {
    const user = userEvent.setup();
    auth.getInvitation.mockResolvedValue({ email: 'nueva@mobilesco.test', nombre: 'Nueva', estado: 'PENDING' });
    auth.registerWithInvitation.mockResolvedValue({ mensaje: 'Listo' });

    abrir('/registro?token=ABC');

    expect(await screen.findByText('Hola, Nueva')).toBeInTheDocument();
    expect(screen.queryByLabelText('Token de invitación')).not.toBeInTheDocument();
    await user.type(screen.getByLabelText('Contraseña'), 'secreta123');
    await user.type(screen.getByLabelText('Confirmar contraseña'), 'secreta123');
    await user.click(screen.getByRole('button', { name: 'Registrar cuenta' }));

    expect(await screen.findByText('Listo')).toBeInTheDocument();
    expect(auth.registerWithInvitation).toHaveBeenCalledWith({
      token: 'ABC', email: 'nueva@mobilesco.test', password: 'secreta123'
    });
  });

  it('avisa si la invitacion vencio y no muestra el formulario', async () => {
    auth.getInvitation.mockResolvedValue({ email: 'nueva@mobilesco.test', nombre: 'Nueva', estado: 'EXPIRED' });
    abrir('/registro?token=ABC');

    expect(await screen.findByText(/Esta invitación venció/)).toBeInTheDocument();
    expect(screen.queryByLabelText('Contraseña')).not.toBeInTheDocument();
  });

  it('sin enlace sigue permitiendo escribir token y correo', () => {
    abrir('/registro');
    expect(screen.getByLabelText('Token de invitación')).toBeInTheDocument();
    expect(screen.getByLabelText('Correo')).toBeInTheDocument();
    expect(auth.getInvitation).not.toHaveBeenCalled();
  });
});
