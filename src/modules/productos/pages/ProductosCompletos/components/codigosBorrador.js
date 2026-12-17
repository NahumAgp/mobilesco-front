// Referencias y códigos de los borradores del asistente (niveles, materiales, colores…), sin dependencias.

export const crearRefBorrador = (tipo) =>
  `draft-${tipo}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export const esRefBorrador = (valor) => String(valor || "").startsWith("draft-");

export const normalizarComparacion = (valor = "") =>
  valor.toString().normalize("NFD").replace(/\p{M}/gu, "").trim().toUpperCase();

const normalizarCodigoBase = (valor = "") =>
  normalizarComparacion(valor).replace(/[^A-Z0-9]/g, "");

const normalizarPalabrasColor = (valor = "") =>
  normalizarComparacion(valor)
    .replace(/[^A-Z]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

export const crearCodigoDisponible = (valor, items = [], refExcluida = "") => {
  const base = normalizarCodigoBase(valor);
  if (!base) return "";
  const usados = new Set(
    items
      .filter((item) => String(item.ref || item.id) !== String(refExcluida))
      .map((item) => normalizarComparacion(item.codigo))
      .filter(Boolean)
  );
  const completar = (largo) => Array.from({ length: largo }, (_, index) => base[index % base.length]).join("");
  const candidatos = [completar(1), completar(2), completar(3)];
  const natural = candidatos.find((codigo) => !usados.has(codigo));
  if (natural) return natural;
  const caracteres = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  for (const caracter of caracteres) {
    const codigo = `${completar(2)}${caracter}`;
    if (!usados.has(codigo)) return codigo;
  }
  for (const primero of caracteres) {
    for (const segundo of caracteres) {
      const codigo = `${completar(1)}${primero}${segundo}`;
      if (!usados.has(codigo)) return codigo;
    }
  }
  return "";
};

export const crearCodigoColorDisponible = (valor, items = [], refExcluida = "") => {
  const palabras = normalizarPalabrasColor(valor);
  if (!palabras.length) return "";

  const usados = new Set(
    items
      .filter((item) => String(item.ref || item.id) !== String(refExcluida))
      .map((item) => normalizarComparacion(item.codigo))
      .filter(Boolean)
  );

  const completar = (palabra, largo) =>
    Array.from({ length: largo }, (_, index) => palabra[index % palabra.length]).join("");

  const candidatos = [];
  const base = completar(palabras[0], 2);

  if (palabras.length === 1) {
    let actual = base;
    candidatos.push(actual);
    for (const letra of palabras[0].slice(2)) {
      actual += letra;
      candidatos.push(actual);
    }
  } else {
    let actual = `${base}${palabras.slice(1).map((palabra) => palabra[0]).join("")}`;
    candidatos.push(actual);
    for (const letra of palabras.slice(1).map((palabra) => palabra.slice(1)).join("")) {
      actual += letra;
      candidatos.push(actual);
    }
  }

  const natural = candidatos.find((codigo) => codigo.length <= 10 && !usados.has(codigo));
  if (natural) return natural;

  const semilla = [...candidatos].reverse().find((codigo) => codigo.length <= 10) || base;
  const caracteres = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  for (const caracter of caracteres) {
    const codigo = `${semilla.slice(0, 9)}${caracter}`;
    if (!usados.has(codigo)) return codigo;
  }

  return "";
};
