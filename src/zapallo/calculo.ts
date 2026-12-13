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
  const base = calcularZapallo(
    {
      productor: "",
      fecha: "",
      precioPide: "0",
      precioVenta: "",
      descartePct: d.toString(),
      notas: "",
    },
    c,
  );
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
    ventaNecesaria: hayPide
      ? pide
          .times(kgPagados)
          .plus(gastos)
          .div(new Decimal(1).minus(g.div(100)))
      : null,
  };
}

/** Precio de venta mínimo: con lo que pide el productor, a cuánto vender la bolsa para guardar tu %. */
export function precioVentaMinimo(c: ConfigZapallo, pideTexto: string, descarteTexto: string, gananciaTexto: string) {
  const pide = leerEscrito(pideTexto);
  const d = leerEscrito(descarteTexto);
  const g = leerEscrito(gananciaTexto);
  if (pide === null || pide.lte(0) || d === null || d.lt(0) || g === null || g.lt(0) || g.gte(100)) return null;
  const r = calcularZapallo(
    {
      productor: "",
      fecha: "",
      precioPide: pide.toString(),
      precioVenta: "",
      descartePct: d.toString(),
      notas: "",
    },
    c,
  );
  const costo = numeroOCero(r.costoTotal);
  const minimo = costo.div(new Decimal(1).minus(g.div(100)));
  return { r, costo, gananciaPct: g, minimo, ganancia: minimo.minus(costo) };
}

// ---------------------------------------------------------------------------------------
// Evaluación de partida (13/12/2026): para partidas con descarte muy alto. Se mira la partida
// entera (los kg que ingresan en el viaje), no una bolsa:
//
//   descarte real      = kg descartados ÷ kg ingresados                      (6.000 ÷ 10.000 = 60 %)
//   kg aprovechables   = kg ingresados − kg descartados                      (10.000 − 6.000 = 4.000)
//   bolsas             = kg aprovechables ÷ kg por bolsa, enteras hacia abajo (4.000 ÷ 21 = 190)
//   ingresos           = bolsas × precio de venta por bolsa                  (190 × 13.000 = 2.470.000)
//   gastos             = (mano de obra + bolsa) × bolsas + flete del viaje
//                        + (carga + descarga + juntada) × kg INGRESADOS       (el descarte también se carga y se junta)
//   tu ganancia        = ingresos × % ganancia                               (como Precio máximo: % de la venta)
//   queda para pagar   = ingresos − gastos − tu ganancia
//   precio máximo/kg   = queda ÷ kg ingresados                               (al productor se le pagan todos los kg)
// Si cambiás una fórmula: agregá una prueba en calculo.test.ts.

/** Textos tal como los escribe la persona. Devuelve null si falta algún dato o no tiene sentido. */
export function evaluarPartida(c: ConfigZapallo, pideTexto: string, descarteKgTexto: string, ventaTexto: string, gananciaTexto: string) {
  const n = numeroOCero;
  const ingresados = n(c.kgViaje);
  const kgBolsa = n(c.kgBolsa);
  const descartados = leerEscrito(descarteKgTexto);
  const venta = leerEscrito(ventaTexto);
  const g = leerEscrito(gananciaTexto);
  if (!ingresados.gt(0) || !kgBolsa.gt(0) || descartados === null || descartados.lt(0) || descartados.gt(ingresados)) return null;
  if (venta === null || venta.lte(0) || g === null || g.lt(0) || g.gte(100)) return null;
  const aprovechables = ingresados.minus(descartados);
  const bolsas = aprovechables.div(kgBolsa).floor();
  const ingresos = bolsas.times(venta);
  const manoObra = n(c.manoObra).times(bolsas);
  const costoBolsas = n(c.costoBolsa).times(bolsas);
  const flete = n(c.precioFlete);
  const carga = n(c.cargaKg).times(ingresados);
  const descarga = n(c.descargaKg).times(ingresados);
  const juntada = n(c.juntadaKg).times(ingresados);
  const gastos = manoObra.plus(costoBolsas).plus(flete).plus(carga).plus(descarga).plus(juntada);
  const ganancia = ingresos.times(g).div(100);
  const queda = ingresos.minus(gastos).minus(ganancia);
  const maximoKg = queda.div(ingresados);
  const pide = leerEscrito(pideTexto);
  const hayPide = pide !== null && pide.gt(0);
  return {
    ingresados,
    descartados,
    descartePct: descartados.div(ingresados).times(100),
    aprovechables,
    kgBolsa,
    bolsas,
    venta,
    ingresos,
    manoObra,
    costoBolsas,
    flete,
    carga,
    descarga,
    juntada,
    gastos,
    gananciaPct: g,
    ganancia,
    queda,
    maximoKg,
    pide: hayPide ? pide : null,
    /** pide − máximo: positivo = cuánto debería bajar por kg. */
    diferencia: hayPide ? pide.minus(maximoKg) : null,
  };
}
