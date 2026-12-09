import { expect, test } from '@playwright/test';
import { installMockApi, seedSession } from './support/mockApi';

const insumos = [
  { id: 11, nombre: 'Microalambre', unidadMedidaId: 1, unidadMedidaSimbolo: 'kg', costoCotizacion: 20 },
  { id: 12, nombre: 'CO2', unidadMedidaId: 1, unidadMedidaSimbolo: 'kg', costoCotizacion: 10 }
];

// Mismo calculo que el back: consumo / rendimiento x (1 + merma%).
const cantidad = (c) => (c.consumo ?? 1) / (c.rendimiento || 1) * (1 + (c.mermaPorcentaje || 0) / 100);

function guardar(data, id) {
  const componentes = data.componentes.map((c) => {
    const insumo = insumos.find((i) => i.id === c.insumoId);
    return { ...c, nombre: insumo.nombre, unidadMedida: 'kg', costoCotizacion: insumo.costoCotizacion, cantidad: cantidad(c) };
  });
  const costoMateriales = componentes.reduce((t, c) => t + c.cantidad * c.costoCotizacion, 0);
  return { ...data, id, version: (data.version ?? -1) + 1, unidadMedida: 'pz', activo: true, componentes, operaciones: [],
    costoMateriales, costoManoObra: 0, minutosManoObra: 0, costoCotizacion: costoMateriales };
}

for (const viewport of [{ width: 1440, height: 1000 }, { width: 390, height: 844 }]) {
  test(`complementos: crea, edita, duplica y protege los usados a ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await installMockApi(page);
    await seedSession(page);
    const enUso = { ...guardar({ nombre: 'ASIENTO NATURAL', unidadMedidaId: 1, componentes: [{ insumoId: 11, consumo: 1 }] }, 40), productos: 3, plantillas: 1 };
    let conjuntos = [enUso];
    let siguienteId = 50;
    await page.route('**/api/v1/insumos**', async (route) => {
      const request = route.request();
      const path = new URL(request.url()).pathname;
      if (!path.includes('/conjuntos')) return route.fulfill({ json: { content: insumos, totalElements: 2, totalPages: 1 } });
      if (request.method() === 'GET') return route.fulfill({ json: conjuntos });
      if (request.method() === 'PATCH') {
        const id = Number(path.split('/').at(-2));
        const activo = new URL(request.url()).searchParams.get('activo') === 'true';
        conjuntos = conjuntos.map((c) => c.id === id ? { ...c, activo } : c);
        return route.fulfill({ json: conjuntos.find((c) => c.id === id) });
      }
      const data = request.postDataJSON();
      const saved = guardar(data, data.id ?? siguienteId++);
      conjuntos = [...conjuntos.filter((c) => c.id !== saved.id), saved];
      return route.fulfill({ json: saved });
    });
    await page.route('**/api/v1/unidades-medida**', (route) => route.fulfill({ json: [{ id: 1, nombre: 'Pieza', simbolo: 'pz', estado: true }] }));

    await page.goto('/insumos/complementos');
    await page.getByRole('button', { name: 'Cerrar notificaciones' }).click();
    await expect(page.getByRole('heading', { name: 'Complementos y conjuntos' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Desactivar ASIENTO NATURAL' })).toBeDisabled();

    await page.getByRole('button', { name: 'Nuevo complemento', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Nombre', { exact: true }).fill('Soldadura');
    await dialog.getByRole('combobox', { name: 'Unidad', exact: true }).selectOption('1');
    await dialog.getByPlaceholder('Buscar insumo...').click();
    await dialog.getByRole('button', { name: 'Microalambre', exact: true }).click();
    await dialog.getByPlaceholder('Buscar insumo...').click();
    await dialog.getByRole('button', { name: 'CO2', exact: true }).click();
    await dialog.getByLabel('Consumo de Microalambre', { exact: true }).fill('1');
    await dialog.getByLabel('Consumo de CO2', { exact: true }).fill('6');
    await dialog.getByLabel('Rendimiento de CO2', { exact: true }).fill('10');
    await dialog.getByRole('button', { name: 'Crear complemento', exact: true }).click();
    await expect(dialog.getByRole('button', { name: 'Guardar para todos los productos', exact: true })).toBeVisible();
    await expect(dialog.getByText('$26.00').first()).toBeVisible();

    await dialog.getByLabel('Consumo de Microalambre', { exact: true }).fill('2');
    await dialog.getByRole('button', { name: 'Guardar para todos los productos', exact: true }).click();
    await expect(dialog.getByText('$46.00').first()).toBeVisible();
    expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await dialog.screenshot({ path: `test-results/complementos-editor-${viewport.width}.png` });
    await dialog.getByRole('button', { name: 'Cerrar editor' }).click();

    const fila = page.getByRole('row', { name: /Soldadura/ });
    await expect(fila.getByText('$46.00').first()).toBeVisible();
    await page.getByRole('button', { name: 'Editar Soldadura' }).click();
    await expect(dialog.getByLabel('Consumo de Microalambre')).toHaveValue('2');
    await expect(dialog.getByLabel('Rendimiento de CO2')).toHaveValue('10');
    await dialog.getByRole('button', { name: 'Cerrar editor' }).click();

    await page.getByRole('button', { name: 'Duplicar Soldadura' }).click();
    await expect(dialog.getByLabel('Nombre', { exact: true })).toHaveValue('Soldadura (COPIA)');
    await expect(dialog.getByRole('button', { name: 'Crear complemento', exact: true })).toBeVisible();
    await dialog.getByRole('button', { name: 'Cerrar editor' }).click();

    await page.getByRole('button', { name: 'Desactivar Soldadura' }).click();
    await expect(page.getByRole('row', { name: /Soldadura/ })).toHaveCount(0);
    await page.getByRole('combobox', { name: 'Estado' }).selectOption('INACTIVOS');
    await expect(page.getByRole('button', { name: 'Activar Soldadura' })).toBeEnabled();
    await page.screenshot({ path: `test-results/complementos-pagina-${viewport.width}.png`, fullPage: true });
  });
}
