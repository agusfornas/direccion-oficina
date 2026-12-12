// Validación y limpieza de Zapallo. Primero se limpia (se interpreta lo que escribió la
// persona), después se valida y se calcula sobre lo limpio. Ver comun/numeros.ts.
import { esNumeroOVacio, leerNumero, normalizarNumero } from "../comun/numeros";
import type { ConfigZapallo, EntradaZapallo } from "./tipos";

export type Errores = Record<string, string>;

export function limpiarPartidaZapallo(e: EntradaZapallo): EntradaZapallo {
  return {
    productor: e.productor.trim().replace(/\s+/g, " "),
    fecha: e.fecha,
    precioPide: normalizarNumero(e.precioPide),
    precioVenta: normalizarNumero(e.precioVenta),
    descartePct: normalizarNumero(e.descartePct ?? ""),
    notas: (e.notas ?? "").trim(),
  };
}

export function validarPartidaZapallo(e: EntradaZapallo): Errores {
  const t: Errores = {};
  if (!e.productor.trim()) t.productor = "Ingresá el productor.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(e.fecha)) t.fecha = "Fecha inválida.";
  if (!(leerNumero(e.precioPide)?.gt(0) ?? false)) t.precioPide = "Ingresá el precio que pide por kg.";
  const v = leerNumero(e.precioVenta);
  if (!esNumeroOVacio(e.precioVenta) || (v !== null && v.lt(0))) t.precioVenta = "Precio inválido.";
  const d = leerNumero(e.descartePct ?? "");
  if (!esNumeroOVacio(e.descartePct ?? "") || (d !== null && d.lt(0))) t.descartePct = "Porcentaje inválido (0 si no hubo descarte).";
  return t;
}

export function limpiarConfigZapallo(c: ConfigZapallo): ConfigZapallo {
  const n = (v: string) => normalizarNumero(v ?? "");
  return {
    kgBolsa: n(c.kgBolsa),
    descartePct: n(c.descartePct),
    manoObra: n(c.manoObra),
    costoBolsa: n(c.costoBolsa),
    precioFlete: n(c.precioFlete),
    kgViaje: n(c.kgViaje),
    cargaKg: n(c.cargaKg),
    descargaKg: n(c.descargaKg),
    juntadaKg: n(c.juntadaKg),
    ...(c.gananciaPct !== undefined ? { gananciaPct: n(c.gananciaPct) } : {}),
  };
}

export function validarConfigZapallo(c: ConfigZapallo): Errores {
  const t: Errores = {};
  const positivo = (k: keyof ConfigZapallo, msg: string) => {
    if (!(leerNumero(c[k])?.gt(0) ?? false)) t[k] = msg;
  };
  const ceroOMas = (k: keyof ConfigZapallo) => {
    const v = leerNumero(c[k]);
    if (v === null || v.lt(0)) t[k] = "Número inválido (0 si no hay).";
  };
  positivo("kgBolsa", "Ingresá los kg de la bolsa.");
  positivo("kgViaje", "Ingresá los kg del viaje.");
  for (const k of ["descartePct", "manoObra", "costoBolsa", "precioFlete", "cargaKg", "descargaKg", "juntadaKg"] as const) ceroOMas(k);
  if (c.gananciaPct !== undefined) {
    const g = leerNumero(c.gananciaPct);
    if (g === null || g.lt(0) || g.gte(100)) t.gananciaPct = "Porcentaje entre 0 y 99.";
  }
  return t;
}
