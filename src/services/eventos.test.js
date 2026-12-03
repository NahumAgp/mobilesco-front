import { afterEach, expect, it, vi } from "vitest";

vi.mock("./api", () => ({ default: vi.fn(), API_BASE_URL: "" }));

import { escucharCambios, estadoConexion } from "./eventos";

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

it("avisa a todas las pantallas con una sola conexión autenticada y la cierra al terminar", async () => {
  localStorage.setItem("token", "token-de-prueba");
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode("event: conectado\ndata: ahora\n\nevent: cambio\ndata: ahora\n\nevent: cambio\ndata: ahora\n\n"));
    },
  });
  const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200, body: stream });
  vi.stubGlobal("fetch", fetchMock);
  const pantallas = [vi.fn(), vi.fn()];
  const desconectar = pantallas.map(escucharCambios);

  await vi.waitFor(() => pantallas.forEach((pantalla) => expect(pantalla).toHaveBeenCalledOnce()));
  expect(estadoConexion()).toBe("conectado");
  expect(fetchMock).toHaveBeenCalledOnce();
  expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe("Bearer token-de-prueba");

  desconectar[0]();
  expect(fetchMock.mock.calls[0][1].signal.aborted).toBe(false);
  desconectar[1]();
  expect(fetchMock.mock.calls[0][1].signal.aborted).toBe(true);
});
