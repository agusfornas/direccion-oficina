// Provincias argentinas (y CABA), para elegir origen y destino de los viajes sin escribir.
import type { ChangeEvent } from "react";

export const PROVINCIAS = [
  "Buenos Aires",
  "CABA",
  "Catamarca",
  "Chaco",
  "Chubut",
  "Córdoba",
  "Corrientes",
  "Entre Ríos",
  "Formosa",
  "Jujuy",
  "La Pampa",
  "La Rioja",
  "Mendoza",
  "Misiones",
  "Neuquén",
  "Río Negro",
  "Salta",
  "San Juan",
  "San Luis",
  "Santa Cruz",
  "Santa Fe",
  "Santiago del Estero",
  "Tierra del Fuego",
  "Tucumán",
];

/**
 * Lista desplegable de provincias. Se guarda el nombre como texto, igual que antes. Si el viaje
 * tenía escrito otro lugar (viajes cargados antes del 04/12/2026, por ejemplo "Rosario"), aparece
 * como opción para no perderlo al editar.
 */
export function SelectProvincia({
  id,
  value,
  onChange,
  invalido,
  vacio,
}: {
  id?: string;
  value: string;
  onChange: (v: string) => void;
  invalido?: boolean;
  vacio: string;
}) {
  const otro = value.trim() !== "" && !PROVINCIAS.includes(value.trim());
  return (
    <select id={id} value={value.trim()} onChange={(e: ChangeEvent<HTMLSelectElement>) => onChange(e.target.value)} className={invalido ? "invalido" : ""}>
      <option value="">{vacio}</option>
      {otro && <option value={value.trim()}>{value.trim()}</option>}
      {PROVINCIAS.map((p) => (
        <option key={p} value={p}>
          {p}
        </option>
      ))}
    </select>
  );
}
