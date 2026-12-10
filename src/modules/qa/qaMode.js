// El apartado de QA solo existe en el laboratorio de pruebas.
// VITE_QA_MODE se fija al construir la imagen del lab (lab/docker-compose.lab.yml).
// En cualquier otro build vale false y Vite elimina el modulo completo del bundle.
export const QA_MODE = import.meta.env.VITE_QA_MODE === "true";
