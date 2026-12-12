// Cuenta de Zapallo: costo de una bolsa terminada y ganancia con tu precio de venta.
//
//   zapallo de la bolsa = precio que pide × (1 + % descarte) × kg de la bolsa
//                         (% descarte de la partida; si está vacío, el de Configuración)
//   flete               = precio del flete ÷ kg del viaje × kg de la bolsa
//   carga / descarga / juntada = $ por kg × kg de la bolsa
//   costo de la bolsa   = zapallo + mano de obra + bolsa + flete + carga + descarga + juntada
//   ganancia por bolsa  = tu precio de venta − costo de la bolsa
//   bolsas del viaje    = kg del viaje ÷ kg de la bolsa (enteras, hacia abajo)
//   ganancia del viaje  = ganancia por bolsa × bolsas
// Si cambiás una fórmula: agregá una prueba en calculo.test.ts.
import { hoy } from "../comun/fechas";
import { Decimal, leerEscrito, numeroOCero, texto } from "../comun/numeros";
import type { ConfigZapallo, EntradaZapallo, ResultadoZapallo } from "./tipos";

export const CONFIG_INICIAL_ZAPALLO: ConfigZapallo = {
  kgBolsa: "21",
  descartePct: "10",
  manoObra: "600",
  costoBolsa: "900",
  precioFlete: "200000",
  kgViaje: "10000",
  cargaKg: "11",
  descargaKg: "11",
  juntadaKg: "20",
  gananciaPct: "10",
};

/** % de ganancia de la configuración (10 si no lo tiene: configuraciones anteriores al 12/12/2026). */
export const gananciaDe = (c: ConfigZapallo) => (c.gananciaPct ?? "").trim() || "10";

export const partidaZapalloVacia = (): EntradaZapallo => ({
  productor: "",
  fecha: hoy(),
  precioPide: "",
  precioVenta: "",
  descartePct: "",
  notas: "",
});

/** `e` y `c` ya limpios (números con punto decimal). */
export function calcularZapallo(e: EntradaZapallo, c: ConfigZapallo): ResultadoZapallo {
  const n = numeroOCero;
  const kg = n(c.kgBolsa);
  const descarte = (e.descartePct ?? "").trim() !== "" ? n(e.descartePct) : n(c.descartePct);
  const precioConDescarte = n(e.precioPide).times(new Decimal(1).plus(descarte.div(100)));
  const zapalloBolsa = precioConDescarte.times(kg);
  const flete = n(c.kgViaje).gt(0) ? n(c.precioFlete).div(n(c.kgViaje)).times(kg) : new Decimal(0);
  const carga = n(c.cargaKg).times(kg);
  const descarga = n(c.descargaKg).times(kg);
  const juntada = n(c.juntadaKg).times(kg);
  const gastos = n(c.manoObra).plus(n(c.costoBolsa)).plus(flete).plus(carga).plus(descarga).plus(juntada);
  const costoTotal = zapalloBolsa.plus(gastos);
  const bolsas = kg.gt(0) ? n(c.kgViaje).div(kg).floor() : new Decimal(0);
  const hayVenta = e.precioVenta.trim() !== "" && n(e.precioVenta).gt(0);
  const gananciaBolsa = hayVenta ? n(e.precioVenta).minus(costoTotal) : null;
  return {
    kgBolsa: texto(kg),
    descartePct: texto(descarte),
    precioConDescarte: texto(precioConDescarte),
    zapalloBolsa: texto(zapalloBolsa),
    manoObra: texto(n(c.manoObra)),
    costoBolsa: texto(n(c.costoBolsa)),
    flete: texto(flete),
    carga: texto(carga),
    descarga: texto(descarga),
    juntada: texto(juntada),
    gastos: texto(gastos),
    costoTotal: texto(costoTotal),
    bolsas: texto(bolsas),
    gananciaBolsa: gananciaBolsa ? texto(gananciaBolsa) : null,
    gananciaTotal: gananciaBolsa ? texto(gananciaBolsa.times(bolsas)) : null,
  };
}

// ---------------------------------------------------------------------------------------
// Calculadora de Zapallo (12/12/2026): la cuenta al revés. Partís de tu precio de venta por
// bolsa y tu % de ganancia (sobre la venta, como en Lavadero) y sale cuánto podés pagar por kg.
//
//   kg que pagás por bolsa = kg de la bolsa × (1 + % descarte)          (21 × 1,10 = 23,1)
//   tu ganancia            = precio de venta × % ganancia               (13.000 × 10 % = 1.300)
//   queda para el zapallo  = venta − gastos − tu ganancia               (13.000 − 2.802 − 1.300 = 8.898)
//   precio máximo por kg   = queda ÷ kg que pagás                       (8.898 ÷ 23,1 = 385,19)
// Y si el productor pide un precio: venta necesaria = (pide × kg que pagás + gastos) ÷ (1 − % ganancia).

/** Textos tal como los escribe la persona. Devuelve null si falta algún dato. */
export function cuantoPuedoPagar(c: ConfigZapallo, ventaTexto: string, descarteTexto: string, gananciaTexto: string, pideTexto: string) {
  const venta = leerEscrito(ventaTexto);
  const d = leerEscrito(descarteTexto);
  const g = leerEscrito(gananciaTexto);
  if (venta === null || venta.lte(0) || d === null || d.lt(0) || g === null || g.lt(0) || g.gte(100)) return null;
  const base = calcularZapallo({ productor: "", fecha: "", precioPide: "0", precioVenta: "", descartePct: d.toString(), notas: "" }, c);
  const kg = numeroOCero(base.kgBolsa);
  if (!kg.gt(0)) return null;
  const kgPagados = kg.times(new Decimal(1).plus(d.div(100)));
  const gastos = numeroOCero(base.gastos);
  const ganancia = venta.times(g).div(100);
  const queda = venta.minus(gastos).minus(ganancia);
  const maximoKg = queda.div(kgPagados);
  const pide = leerEscrito(pideTexto);
  const hayPide = pide !== null && pide.gt(0);
  return {
    venta,
    descartePct: d,
    gananciaPct: g,
    kgBolsa: kg,
    kgPagados,
    gastos,
    ganancia,
    queda,
    maximoKg,
    pide: hayPide ? pide : null,
    alcanza: hayPide ? pide.lte(maximoKg.plus(1e-6)) : null,
    sobraKg: hayPide ? maximoKg.minus(pide) : null,
    sobraBolsa: hayPide ? maximoKg.minus(pide).times(kgPagados) : null,
    ventaNecesaria: hayPide ? pide.times(kgPagados).plus(gastos).div(new Decimal(1).minus(g.div(100))) : null,
  };
}

/** Precio de venta mínimo: con lo que pide el productor, a cuánto vender la bolsa para guardar tu %. */
export function precioVentaMinimo(c: ConfigZapallo, pideTexto: string, descarteTexto: string, gananciaTexto: string) {
  const pide = leerEscrito(pideTexto);
  const d = leerEscrito(descarteTexto);
  const g = leerEscrito(gananciaTexto);
  if (pide === null || pide.lte(0) || d === null || d.lt(0) || g === null || g.lt(0) || g.gte(100)) return null;
  const r = calcularZapallo({ productor: "", fecha: "", precioPide: pide.toString(), precioVenta: "", descartePct: d.toString(), notas: "" }, c);
  const costo = numeroOCero(r.costoTotal);
  const minimo = costo.div(new Decimal(1).minus(g.div(100)));
  return { r, costo, gananciaPct: g, minimo, ganancia: minimo.minus(costo) };
}

// ---------------------------------------------------------------------------------------
// Evaluación de partida (12/12/2026): una partida con más descarte que el normal te cuesta más,
// porque pagás kilos que después tirás. El precio recomendado es el que, con el descarte de esta
// partida, te deja la bolsa al mismo costo que con el descarte normal (el de la cuenta):
//
//   precio recomendado = precio que pide × (1 + descarte normal) ÷ (1 + descarte de la partida)
//                        (350 × 1,10 ÷ 1,20 = 320,83)
//   Si la partida tiene igual o menos descarte que el normal, el recomendado es lo que pide.
//   impacto por bolsa  = costo de la bolsa con este descarte − costo con el normal  (11.622 − 10.887 = 735)
//   impacto del viaje  = impacto por bolsa × bolsas del viaje                        (735 × 476 = 349.860)

/** Textos tal como los escribe la persona. Devuelve null si falta algún dato. */
export function evaluarPartida(c: ConfigZapallo, pideTexto: string, descarteTexto: string, normalTexto: string) {
  const pide = leerEscrito(pideTexto);
  const d = leerEscrito(descarteTexto);
  const dn = leerEscrito(normalTexto);
  if (pide === null || pide.lte(0) || d === null || d.lt(0) || dn === null || dn.lt(0)) return null;
  const cuenta = (desc: Decimal) =>
    calcularZapallo({ productor: "", fecha: "", precioPide: pide.toString(), precioVenta: "", descartePct: desc.toString(), notas: "" }, c);
  const normal = cuenta(dn);
  const partida = cuenta(d);
  const costoNormal = numeroOCero(normal.costoTotal);
  const costoPartida = numeroOCero(partida.costoTotal);
  const impactoBolsa = costoPartida.minus(costoNormal);
  const bolsas = numeroOCero(partida.bolsas);
  const baja = d.gt(dn);
  const recomendado = baja ? pide.times(dn.div(100).plus(1)).div(d.div(100).plus(1)) : pide;
  return {
    pide,
    descartePct: d,
    normalPct: dn,
    kgBolsa: numeroOCero(partida.kgBolsa),
    normal,
    partida,
    costoNormal,
    costoPartida,
    impactoBolsa,
    bolsas,
    impactoViaje: impactoBolsa.times(bolsas),
    baja,
    recomendado,
    rebajaKg: pide.minus(recomendado),
  };
}
