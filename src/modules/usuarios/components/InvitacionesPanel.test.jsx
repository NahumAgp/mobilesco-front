import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const auth = vi.hoisted(() => ({
  createInvitation: vi.fn(),
  getInvitations: vi.fn(),
  renewInvitation: vi.fn(),
  cancelInvitation: vi.fn()
}));

vi.mock('../../auth/services/authService', () => auth);

import InvitacionesPanel from './InvitacionesPanel';

const vencida = {
  id: 7, nombre: 'Ana', apellidoPaterno: 'Ruiz', email: 'ana@mobilesco.test', rol: 'ALMACEN',
  estado: 'EXPIRED', expiresAt: '2026-12-01T10:00:00'
};
const usada = {
  id: 8, nombre: 'Luis', apellidoPaterno: 'Soto', email: 'luis@mobilesco.test', rol: 'ALMACEN',
  estado: 'USED', usedAt: '2026-12-02T10:00:00'
};

describe('InvitacionesPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    auth.getInvitations.mockResolvedValue({ content: [vencida, usada], totalElements: 2, totalPages: 1 });
  });

  it('renueva una vencida y muestra el enlace nuevo cuando el correo no salio', async () => {
    const user = userEvent.setup();
    auth.renewInvitation.mockResolvedValue({ ...vencida, token: 'NUEVO', estado: 'PENDING', correoEnviado: false });
    render(<InvitacionesPanel roles={['ALMACEN']} onSuccess={vi.fn()} onError={vi.fn()} />);

    await user.click(await screen.findByRole('button', { name: 'Renovar' }));

    expect(await screen.findByLabelText('Enlace de invitación')).toHaveValue(`${window.location.origin}/registro?token=NUEVO`);
    expect(screen.getByText(/El correo no se envió/)).toBeInTheDocument();
    expect(auth.renewInvitation).toHaveBeenCalledWith(7);
  });

  it('pide confirmar antes de cancelar y no ofrece acciones en las aceptadas', async () => {
    const user = userEvent.setup();
    auth.cancelInvitation.mockResolvedValue(null);
    render(<InvitacionesPanel roles={['ALMACEN']} onSuccess={vi.fn()} onError={vi.fn()} />);

    const cancelar = await screen.findAllByRole('button', { name: 'Cancelar' });
    expect(cancelar).toHaveLength(1);
    await user.click(cancelar[0]);
    expect(auth.cancelInvitation).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Sí, cancelar' }));
    expect(auth.cancelInvitation).toHaveBeenCalledWith(7);
  });
});
