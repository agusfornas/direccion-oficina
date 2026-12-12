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
import { Decimal, numeroOCero, texto } from "../comun/numeros";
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
};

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
