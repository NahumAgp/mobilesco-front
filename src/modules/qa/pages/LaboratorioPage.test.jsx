import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import LaboratorioPage from './LaboratorioPage';

vi.mock('../services/laboratorioService', () => ({
  obtenerEstadoLaboratorio: vi.fn(),
  obtenerTrabajoLaboratorio: vi.fn(),
  pedirAccionLaboratorio: vi.fn()
}));

import {
  obtenerEstadoLaboratorio,
  obtenerTrabajoLaboratorio,
  pedirAccionLaboratorio
} from '../services/laboratorioService';

const vista = (extra = {}) => ({
  ejecutor: { activo: true, latido: new Date().toISOString() },
  copias: [{ nombre: 'base', fecha: '2026-12-16T10:00:00Z', bytes: 3 * 1024 * 1024, automatica: false }],
  actual: null,
  trabajos: [],
  ...extra
});

const mostrar = () => render(<MemoryRouter><LaboratorioPage /></MemoryRouter>);

describe('LaboratorioPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    obtenerTrabajoLaboratorio.mockResolvedValue({ id: 'x', accion: 'reiniciar', estado: 'en_espera', log: '' });
  });

  it('pide confirmación antes de reiniciar y envía el pedido', async () => {
    obtenerEstadoLaboratorio.mockResolvedValue(vista());
    pedirAccionLaboratorio.mockResolvedValue({ id: '20261216-100000-abc123', accion: 'reiniciar', estado: 'en_espera' });
    mostrar();

    fireEvent.click(await screen.findByRole('button', { name: 'Reiniciar en blanco' }));
    expect(pedirAccionLaboratorio).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Sí, reiniciar en blanco' }));

    await waitFor(() => expect(pedirAccionLaboratorio).toHaveBeenCalledWith('reiniciar', { nombre: '', confirmacion: '' }));
  });

  it('para duplicar exige escribir DUPLICAR', async () => {
    obtenerEstadoLaboratorio.mockResolvedValue(vista());
    pedirAccionLaboratorio.mockResolvedValue({ id: '20261216-100000-abc123', accion: 'duplicar', estado: 'en_espera' });
    mostrar();

    fireEvent.click(await screen.findByRole('button', { name: 'Duplicar producción' }));
    const confirmar = screen.getByRole('button', { name: 'Sí, duplicar producción' });
    expect(confirmar).toBeDisabled();

    fireEvent.change(screen.getByLabelText('Escribe DUPLICAR para confirmar'), { target: { value: 'DUPLICAR' } });
    expect(confirmar).toBeEnabled();
    fireEvent.click(confirmar);

    await waitFor(() => expect(pedirAccionLaboratorio).toHaveBeenCalledWith('duplicar', { nombre: '', confirmacion: 'DUPLICAR' }));
  });

  it('avisa si el nombre de la copia ya existe y restablece desde la lista', async () => {
    obtenerEstadoLaboratorio.mockResolvedValue(vista());
    mostrar();

    fireEvent.change(await screen.findByLabelText('Nombre de la copia'), { target: { value: 'base' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(screen.getByText(/se reemplazará/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Restablecer base' }));
    expect(screen.getByRole('dialog', { name: 'Confirmar acción' })).toHaveTextContent('Restablecer copia · base');
  });

  it('bloquea los botones si el ejecutor está apagado o hay una acción en curso', async () => {
    obtenerEstadoLaboratorio.mockResolvedValue(vista({ ejecutor: { activo: false, latido: null } }));
    const { unmount } = mostrar();

    expect(await screen.findByText(/no está encendido/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reiniciar en blanco' })).toBeDisabled();
    unmount();

    const actual = { id: '20261216-100000-abc123', accion: 'guardar', nombre: 'x', estado: 'en_curso', por: 'admin@lab' };
    obtenerEstadoLaboratorio.mockResolvedValue(vista({ actual, trabajos: [actual] }));
    mostrar();
    expect(await screen.findByText(/trabajando/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Duplicar producción' })).toBeDisabled();
  });
});
