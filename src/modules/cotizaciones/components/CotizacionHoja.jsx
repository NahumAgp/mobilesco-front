import { useEffect, useState } from "react";
import { obtenerLogoDocumentoUrl } from "../../../utils/documentLogo.js";
import { cantidadTexto, datosEmpresa, fechaLarga, filasTotalesCotizacion, importe } from "../../../utils/formatoDocumentoMobilesco.js";
import { clienteHoja, descripcionPartida, reunirDatosCotizacion, totalesCotizacion } from "../utils/cotizacionPdf.js";
import "./cotizacion-hoja.css";

/** Cotización dibujada como hoja carta, con el mismo formato que el PDF. */
export default function CotizacionHoja({ cotizacion }) {
  const [datos, setDatos] = useState({ cliente: null, config: null });
  const [logo, setLogo] = useState("");

  useEffect(() => {
    let vigente = true;
    reunirDatosCotizacion(cotizacion).then((d) => { if (vigente) setDatos(d); });
    return () => { vigente = false; };
  }, [cotizacion]);
  useEffect(() => {
    let vigente = true;
    obtenerLogoDocumentoUrl().then((url) => { if (vigente) setLogo(url); }).catch(() => {});
    return () => { vigente = false; };
  }, []);

  const empresa = datosEmpresa(datos.config);
  const c = clienteHoja(cotizacion, datos.cliente);
  const filas = filasTotalesCotizacion(totalesCotizacion(cotizacion));
  const unidades = cotizacion.unidadesFlete || 1;

  return <article className="hoja" aria-label={`Cotización ${cotizacion.folio}`}>
    <header className="hoja-head">
      <span className="hoja-bar" />
      {logo ? <img className="hoja-logo" src={logo} alt="Mobilesco" /> : <strong className="hoja-logo-text">Mobilesco</strong>}
      <span className="hoja-bar" />
    </header>

    <section className="hoja-empresa">
      <ul className="hoja-contacto">{[...empresa.correos, ...empresa.redes].slice(0, 4).map((l) => <li key={l}>{l}</li>)}</ul>
      <div className="hoja-fabrica"><strong>FÁBRICA</strong>{empresa.direccion.map((l) => <span key={l}>{l}</span>)}</div>
      <div className="hoja-telefonos">{empresa.telefonos.map((t) => <span key={t}>Tel. {t}</span>)}{empresa.whatsapp && <span>WhatsApp: {empresa.whatsapp}</span>}</div>
      <div className="hoja-folio">
        <h2>COTIZACIÓN</h2>
        <div className="hoja-folio-box"><small>F O L I O</small><p><span>Nº</span><b>{cotizacion.folio}</b></p></div>
        <small className="hoja-rfc">R.F.C. {empresa.rfc}</small>
      </div>
    </section>

    <section className="hoja-caja hoja-grid-2">
      <p><label>FECHA:</label>{fechaLarga(cotizacion.fechaEmision)}</p>
      <p><label>VÁLIDA HASTA:</label>{fechaLarga(cotizacion.fechaVencimiento)}</p>
    </section>

    <section className="hoja-caja hoja-cliente">
      <p className="span-2"><label>CLIENTE:</label>{c.nombre}</p>
      <p><label>CORREO:</label>{c.correo}</p>
      <p className="span-2"><label>DIRECCIÓN:</label>{c.direccion}</p>
      <p><label>C.P.:</label>{c.codigoPostal}</p>
      <p><label>CIUDAD:</label>{c.ciudad}</p>
      <p><label>R.F.C.:</label>{c.rfc}</p>
      <p><label>TEL.:</label>{c.telefono}</p>
    </section>

    {cotizacion.condiciones && <section className="hoja-caja"><p><label>CONDICIONES DE VENTA:</label>{cotizacion.condiciones}</p></section>}

    <table className="hoja-tabla">
      <thead><tr><th>CANTIDAD</th><th>D E S C R I P C I Ó N</th><th>PRECIO UNIT.</th><th>IMPORTE</th></tr></thead>
      <tbody>
        {(cotizacion.detalles || []).map((d, i) => <tr key={d.id ?? i}>
          <td className="num-center">{cantidadTexto(d.cantidad)}</td>
          <td>{descripcionPartida(d).toUpperCase()}</td>
          <td className="num">{importe(d.precioUnitario)}</td>
          <td className="num">{importe(d.importe)}</td>
        </tr>)}
        <tr className="hoja-relleno"><td /><td /><td /><td /></tr>
      </tbody>
    </table>

    <section className="hoja-totales">
      <div className="hoja-observaciones"><label>OBSERVACIONES:</label>
        {Number(cotizacion.flete) > 0 && unidades > 1 && <span>Flete calculado para {unidades} unidades.</span>}
      </div>
      <dl>{filas.map(([etiqueta, valor], i) => <div key={etiqueta} className={i === filas.length - 1 ? "is-total" : ""}><dt>{etiqueta}</dt><dd>{importe(valor)}</dd></div>)}</dl>
    </section>

    <p className="hoja-nota">Precios expresados en moneda nacional. Gracias por su preferencia. Cotización válida hasta el {fechaLarga(cotizacion.fechaVencimiento)}.</p>

    <footer className="hoja-firmas"><span>Aceptación del Cliente</span><span>Atentamente, Mobilesco</span></footer>
  </article>;
}
