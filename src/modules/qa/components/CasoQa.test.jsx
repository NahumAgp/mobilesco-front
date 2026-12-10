import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import CasoQa from './CasoQa';

const caso = {
  id: 'USR-01',
  titulo: 'Crear un rol nuevo',
  prioridad: 'alta',
  tipo: 'funcional',
  usuario: 'admin@lab.mobilesco',
  pasos: ['Abre Usuarios y accesos.', 'Haz clic en Nuevo rol.'],
  esperado: ['Aparece «Rol creado correctamente.».']
};

describe('CasoQa', () => {
  const abrir = () => userEvent.click(screen.getByRole('button', { name: /Crear un rol nuevo/ }));

  it('inicia colapsado y al abrirlo muestra pasos y resultado esperado', async () => {
    render(<CasoQa caso={caso} onRegistrar={vi.fn()} />);

    expect(screen.getByText('USR-01')).toBeInTheDocument();
    expect(screen.getByLabelText('Pendiente')).toBeInTheDocument();
    expect(screen.queryByText('Haz clic en Nuevo rol.')).not.toBeInTheDocument();

    await abrir();

    expect(screen.getByText('Haz clic en Nuevo rol.')).toBeInTheDocument();
    expect(screen.getByText('Aparece «Rol creado correctamente.».')).toBeInTheDocument();
  });

  it('aprueba el caso con un clic', async () => {
    const onRegistrar = vi.fn().mockResolvedValue();
    render(<CasoQa caso={caso} onRegistrar={onRegistrar} />);

    await abrir();
    await userEvent.click(screen.getByRole('button', { name: /Aprobar/ }));

    expect(onRegistrar).toHaveBeenCalledWith('USR-01', 'aprobado', '');
  });

  it('exige notas para marcar un caso como fallido', async () => {
    const onRegistrar = vi.fn().mockResolvedValue();
    render(<CasoQa caso={caso} onRegistrar={onRegistrar} />);

    await abrir();
    await userEvent.click(screen.getByRole('button', { name: /Falló/ }));
    const guardar = screen.getByRole('button', { name: /Guardar como fallido/ });
    expect(guardar).toBeDisabled();

    await userEvent.type(screen.getByLabelText(/Qué falló/), 'No apareció el mensaje');
    await userEvent.click(guardar);

    expect(onRegistrar).toHaveBeenCalledWith('USR-01', 'fallido', 'No apareció el mensaje');
  });

  it('muestra la palomita verde y quién aprobó', () => {
    render(
      <CasoQa
        caso={caso}
        resultado={{ estado: 'aprobado', nombrePor: 'Ana', fecha: '2026-12-10T10:00:00Z', historial: [] }}
        onRegistrar={vi.fn()}
      />
    );

    expect(screen.getByLabelText('Aprobado')).toHaveClass('bi-check-circle-fill');
    expect(screen.getByText(/Aprobado por Ana/)).toBeInTheDocument();
  });
});
