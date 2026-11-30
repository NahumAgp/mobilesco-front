import { obtenerCliente } from "../../clientes/services/clientes.js";
import { obtenerConfiguracionSistema } from "../../configuracion/services/configuracionSistema.js";
import {
  ciudadCliente, crearDocumento, descargarBlob, direccionCliente, fechaLarga, filasTotalesCotizacion, nombreCliente, redondear
} from "../../../utils/formatoDocumentoMobilesco.js";

const NOTA_PRECIOS = "Precios expresados en moneda nacional. Gracias por su preferencia.";

/** Cliente y datos de empresa para la hoja; si alguna consulta falla, la hoja se arma sin ese dato. */
export async function reunirDatosCotizacion(cotizacion) {
  const intentar = async (fn) => { try { return await fn(); } catch { return null; } };
  const [cliente, config] = await Promise.all([
    cotizacion.clienteId ? intentar(() => obtenerCliente(cotizacion.clienteId)) : null,
    intentar(() => obtenerConfiguracionSistema())
  ]);
  return { cliente, config };
}

export const totalesCotizacion = (c) => ({
  subtotal: redondear(c.subtotalVenta),
  descuento: redondear(c.montoDescuento),
  flete: redondear(c.flete),
  ivaPorcentaje: Number(c.ivaPorcentaje || 0),
  iva: redondear(c.montoIva),
  total: redondear(c.total)
});

/** Datos del cliente tal como se imprimen en la hoja. */
export function clienteHoja(cotizacion, cliente) {
  const nombre = nombreCliente(cliente, cotizacion.clienteNombre) || "PÚBLICO GENERAL";
  return {
    nombre: nombre.toUpperCase(),
    direccion: direccionCliente(cliente).toUpperCase(),
    ciudad: ciudadCliente(cliente).toUpperCase(),
    codigoPostal: cliente?.codigoPostal || "",
    rfc: (cliente?.rfc || "").toUpperCase(),
    correo: cliente?.correo || cotizacion.clienteCorreo || "",
    telefono: cliente?.whatsapp || cliente?.telefono || cotizacion.clienteWhatsapp || ""
  };
}

export const descripcionPartida = (d) => [d.nombre, d.sku && `(${d.sku})`].filter(Boolean).join(" ");

export async function crearPdfCotizacion(cotizacion, datos) {
  const { cliente, config } = datos || await reunirDatosCotizacion(cotizacion);
  const { pdf, texto, fuente, cajaDatos, tablaPartidas, bloqueTotales, firmas } =
    await crearDocumento({ titulo: "COTIZACIÓN", folio: cotizacion.folio, config });
  const c = clienteHoja(cotizacion, cliente);

  cajaDatos(57, 11, [
    { etiqueta: "FECHA:", valor: fechaLarga(cotizacion.fechaEmision), x: 14, xValor: 38, ancho: 70 },
    { etiqueta: "VÁLIDA HASTA:", valor: fechaLarga(cotizacion.fechaVencimiento), x: 113, xValor: 137, ancho: 64 }
  ], [111]);

  cajaDatos(71, 19, [
    { etiqueta: "CLIENTE:", valor: c.nombre, x: 14, xValor: 38, ancho: 92 },
    { etiqueta: "CORREO:", valor: c.correo, x: 134, xValor: 148, ancho: 54 },
    { etiqueta: "DIRECCIÓN:", valor: c.direccion, x: 14, xValor: 38, fila: 1, ancho: 118 },
    { etiqueta: "C.P.:", valor: c.codigoPostal, x: 158, xValor: 167, fila: 1, ancho: 34 },
    { etiqueta: "CIUDAD:", valor: c.ciudad, x: 14, xValor: 38, fila: 2, ancho: 52 },
    { etiqueta: "R.F.C.:", valor: c.rfc, x: 92, xValor: 104, fila: 2, ancho: 28 },
    { etiqueta: "TEL.:", valor: c.telefono, x: 134, xValor: 148, fila: 2, ancho: 54 }
  ]);

  let yTabla = 93;
  if (cotizacion.condiciones) {
    const lineas = pdf.splitTextToSize(cotizacion.condiciones, 146).slice(0, 2);
    cajaDatos(93, 13, [{ etiqueta: "CONDICIONES DE VENTA:", valor: "", x: 14, xValor: 54 }]);
    fuente(8.5, "normal", [20, 20, 20]);
    texto(lineas, 54, 97.5);
    yTabla = 109;
  }

  const yTotales = tablaPartidas(yTabla, (cotizacion.detalles || []).map((d) => ({
    cantidad: d.cantidad, descripcion: descripcionPartida(d), precio: d.precioUnitario, importe: d.importe
  })), 225);
  const filas = filasTotalesCotizacion(totalesCotizacion(cotizacion));
  const unidades = cotizacion.unidadesFlete || 1;
  const observacion = Number(cotizacion.flete) > 0 && unidades > 1 ? `Flete calculado para ${unidades} unidades.` : "";
  const y = bloqueTotales(yTotales, filas, observacion);

  fuente(8.5, "italic", [70, 70, 70]);
  texto(`${NOTA_PRECIOS} Cotización válida hasta el ${fechaLarga(cotizacion.fechaVencimiento)}.`, 13, y + 5);

  firmas("Aceptación del Cliente", "Atentamente, Mobilesco");
  return pdf.output("blob");
}

export async function descargarPdfCotizacion(cotizacion) {
  descargarBlobCotizacion(await crearPdfCotizacion(cotizacion), cotizacion.folio);
}

function descargarBlobCotizacion(blob, folio) {
  descargarBlob(blob, `${folio}.pdf`);
}

/** Deja solo dígitos; los números mexicanos de 10 dígitos reciben el prefijo 52. */
export function normalizarWhatsApp(numero) {
  const digitos = String(numero || "").replace(/\D/g, "");
  if (!digitos) return "";
  return digitos.length === 10 ? `52${digitos}` : digitos;
}

export function mensajeWhatsAppCotizacion(cotizacion) {
  const saludo = cotizacion.clienteNombre ? `Hola ${cotizacion.clienteNombre}` : "Hola";
  return `${saludo}, te comparto la cotización. Quedo atento a tus comentarios.`;
}

export function urlWhatsApp(numero, texto) {
  const telefono = normalizarWhatsApp(numero);
  return `https://wa.me/${telefono}?text=${encodeURIComponent(texto)}`;
}

const esCelular = () => typeof navigator !== "undefined"
  && (navigator.userAgentData?.mobile ?? /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || ""));

/**
 * Abre la pestaña de WhatsApp en el mismo clic, antes de cualquier espera, para que el navegador
 * no la bloquee. En celular no abre nada porque se usa el menú "Compartir".
 */
export function prepararVentanaWhatsApp() {
  if (esCelular()) return null;
  const ventana = window.open("about:blank", "_blank");
  if (ventana) {
    ventana.opener = null;
    try { ventana.document.title = "Abriendo WhatsApp…"; ventana.document.body.innerHTML = "<p style=\"font-family:sans-serif;padding:24px\">Abriendo WhatsApp…</p>"; } catch { /* otra ventana */ }
  }
  return ventana;
}

/*
 * Envío gratuito, sin la API de WhatsApp Business:
 * - En celular abre el menú "Compartir" con el PDF adjunto (se elige WhatsApp y el contacto).
 * - En computadora descarga el PDF y abre el chat del cliente con el mensaje ya escrito;
 *   el PDF se arrastra al chat, porque los enlaces de WhatsApp no pueden adjuntar archivos.
 */
export async function enviarCotizacionWhatsApp(cotizacion, ventanaPrevia) {
  const ventana = ventanaPrevia === undefined ? prepararVentanaWhatsApp() : ventanaPrevia;
  try {
    const blob = await crearPdfCotizacion(cotizacion);
    const texto = mensajeWhatsAppCotizacion(cotizacion);
    const archivo = new File([blob], `${cotizacion.folio}.pdf`, { type: "application/pdf" });

    if (!ventana && esCelular() && navigator.canShare?.({ files: [archivo] })) {
      try {
        await navigator.share({ files: [archivo], text: texto });
        return { modo: "compartido" };
      } catch (e) {
        if (e?.name === "AbortError") return { modo: "cancelado" };
        // Si el menú de compartir falla, se continúa con la descarga y el enlace de WhatsApp.
      }
    }

    descargarBlobCotizacion(blob, cotizacion.folio);
    const url = urlWhatsApp(cotizacion.clienteWhatsapp, texto);
    let abierto = false;
    if (ventana && !ventana.closed) { ventana.location.href = url; abierto = true; }
    else {
      const nueva = window.open(url, "_blank");
      if (nueva) { nueva.opener = null; abierto = true; }
    }
    return { modo: "chat", url, abierto, sinNumero: !normalizarWhatsApp(cotizacion.clienteWhatsapp) };
  } catch (e) {
    if (ventana && !ventana.closed) ventana.close();
    throw e;
  }
}

/** Texto para mostrar al usuario después de enviar. */
export function resultadoWhatsAppTexto(resultado, folio) {
  if (resultado?.modo === "compartido") return "Cotización compartida.";
  if (resultado?.modo === "cancelado") return "";
  const base = `Se descargó ${folio}.pdf. Arrástralo al chat de WhatsApp para adjuntarlo.`;
  const contacto = resultado?.sinNumero ? " El cliente no tiene WhatsApp registrado: elige el contacto en WhatsApp." : "";
  return resultado?.abierto ? `${base}${contacto}` : `${base}${contacto} Tu navegador bloqueó la ventana de WhatsApp.`;
}
