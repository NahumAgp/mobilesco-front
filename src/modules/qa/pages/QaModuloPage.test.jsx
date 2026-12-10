import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import QaModuloPage from './QaModuloPage';

vi.mock('../services/qaService', () => ({
  obtenerModuloQa: vi.fn(),
  registrarResultado: vi.fn(),
  urlArchivoQa: (nombre) => `/qa-api/archivos/${nombre}`
}));

import { obtenerModuloQa } from '../services/qaService';

const vista = (extra = {}) => ({
  modulo: {
    id: 'abastecimiento-cfdi',
    nombre: 'Abastecimiento y facturas CFDI',
    secciones: [{ id: 's1', nombre: 'Sección', casos: [] }],
    ...extra
  },
  resultados: {},
  resumen: { total: 0, aprobado: 0, fallido: 0, bloqueado: 0, pendiente: 0 }
});

const mostrar = () => render(
  <MemoryRouter initialEntries={['/qa/abastecimiento-cfdi']}>
    <Routes><Route path="/qa/:moduloId" element={<QaModuloPage />} /></Routes>
  </MemoryRouter>
);

describe('QaModuloPage', () => {
  it('muestra los archivos de prueba del módulo con enlace de descarga', async () => {
    obtenerModuloQa.mockResolvedValue(vista({
      archivos: [{ nombre: 'cfdi-01.xml', descripcion: 'Factura válida' }]
    }));
    mostrar();

    const enlace = await screen.findByRole('link', { name: 'cfdi-01.xml' });
    expect(enlace).toHaveAttribute('href', '/qa-api/archivos/cfdi-01.xml');
    expect(enlace).toHaveAttribute('download', 'cfdi-01.xml');
    expect(screen.getByText(/Factura válida/)).toBeInTheDocument();
  });

  it('no muestra el bloque de archivos si el módulo no tiene', async () => {
    obtenerModuloQa.mockResolvedValue(vista());
    mostrar();

    expect(await screen.findByText('Abastecimiento y facturas CFDI')).toBeInTheDocument();
    expect(screen.queryByText('Archivos de prueba')).not.toBeInTheDocument();
  });
});
