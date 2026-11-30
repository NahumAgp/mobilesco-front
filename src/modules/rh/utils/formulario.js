/** Actualiza un campo de un objeto de formulario: campo(form, setForm, "nombre") → onChange. */
export const campo = (form, setForm, key, leer = (e) => e.target.value) => (e) => setForm({ ...form, [key]: leer(e) });
