// Pruebas de la cuenta de Zapallo, con el ejemplo del dueño (12/12/2026).
import { describe, expect, it } from "vitest";
import { Decimal } from "../comun/numeros";
import { calcularZapallo, CONFIG_INICIAL_ZAPALLO, cuantoPuedoPagar, evaluarPartida, partidaZapalloVacia, precioVentaMinimo } from "./calculo";
import { limpiarConfigZapallo, limpiarPartidaZapallo, validarConfigZapallo, validarPartidaZapallo } from "./validar";

const partida = (pide: string, venta: string) =>
  limpiarPartidaZapallo({ ...partidaZapalloVacia(), productor: "X", precioPide: pide, precioVenta: venta });

describe("Zapallo: costo de la bolsa terminada", () => {
  it("ejemplo del dueño: pide $ 350 → bolsa terminada $ 10.887", () => {
    const r = calcularZapallo(partida("350", ""), CONFIG_INICIAL_ZAPALLO);
    expect(r.precioConDescarte).toBe("385"); // 350 + 10 %
    expect(r.zapalloBolsa).toBe("8085"); // 385 × 21
    expect(r.manoObra).toBe("600");
    expect(r.costoBolsa).toBe("900");
    expect(r.flete).toBe("420"); // 200.000 ÷ 10.000 × 21
    expect(r.carga).toBe("231"); // 11 × 21
    expect(r.descarga).toBe("231");
    expect(r.juntada).toBe("420"); // 20 × 21
    expect(r.gastos).toBe("2802");
    expect(r.costoTotal).toBe("10887");
    expect(r.bolsas).toBe("476"); // 10.000 ÷ 21 = 476,19 → 476 enteras
    expect(r.gananciaBolsa).toBeNull(); // sin precio de venta
    expect(r.gananciaTotal).toBeNull();
  });
  it("con precio de venta: ganancia por bolsa y del viaje", () => {
    const r = calcularZapallo(partida("350", "13.000"), CONFIG_INICIAL_ZAPALLO);
    expect(r.gananciaBolsa).toBe("2113"); // 13.000 − 10.887
    expect(r.gananciaTotal).toBe("1005788"); // 2.113 × 476
  });
  it("si vendés por debajo del costo, la ganancia da negativa", () => {
    expect(calcularZapallo(partida("350", "10000"), CONFIG_INICIAL_ZAPALLO).gananciaBolsa).toBe("-887");
  });
  it("otra bolsa: 25 kg cambia el zapallo, el flete, la carga, la descarga y la juntada", () => {
    const r = calcularZapallo(partida("350", ""), { ...CONFIG_INICIAL_ZAPALLO, kgBolsa: "25" });
    expect(r.zapalloBolsa).toBe("9625");
    expect(r.flete).toBe("500");
    expect(r.costoTotal).toBe(String(9625 + 600 + 900 + 500 + 275 + 275 + 500));
    expect(r.bolsas).toBe("400");
  });
});

describe("Zapallo: lo que escribe la persona", () => {
  it("precios con punto de miles o coma decimal", () => {
    const e = partida("350,5", "13.000");
    expect([e.precioPide, e.precioVenta]).toEqual(["350.5", "13000"]);
    expect(limpiarConfigZapallo({ ...CONFIG_INICIAL_ZAPALLO, precioFlete: "200.000", kgViaje: "10.000" }).precioFlete).toBe("200000");
  });
  it("validaciones", () => {
    expect(validarPartidaZapallo(limpiarPartidaZapallo(partidaZapalloVacia()))).toMatchObject({ productor: expect.any(String), precioPide: expect.any(String) });
    expect(validarPartidaZapallo(partida("350", ""))).toEqual({});
    expect(validarPartidaZapallo(partida("350", "-1")).precioVenta).toBeDefined();
    expect(validarConfigZapallo(CONFIG_INICIAL_ZAPALLO)).toEqual({});
    expect(validarConfigZapallo({ ...CONFIG_INICIAL_ZAPALLO, kgBolsa: "0" }).kgBolsa).toBeDefined();
  });
});

describe("Zapallo: descarte de la partida (12/12/2026)", () => {
  it("vacío usa el de Configuración (10 %); 0 % = sin descarte", () => {
    const con = calcularZapallo(partida("350", ""), CONFIG_INICIAL_ZAPALLO);
    expect(con.descartePct).toBe("10");
    expect(con.costoTotal).toBe("10887");
    const sin = calcularZapallo({ ...partida("350", ""), descartePct: "0" }, CONFIG_INICIAL_ZAPALLO);
    expect(sin.descartePct).toBe("0");
    expect(sin.zapalloBolsa).toBe("7350"); // 350 × 21
    expect(sin.costoTotal).toBe("10152"); // 7.350 + 2.802
    expect(sin.bolsas).toBe("476"); // el descarte no cambia las bolsas
  });
  it("otro % solo para la partida", () => {
    const r = calcularZapallo(limpiarPartidaZapallo({ ...partidaZapalloVacia(), productor: "X", precioPide: "350", precioVenta: "", descartePct: "5" }), CONFIG_INICIAL_ZAPALLO);
    expect(r.precioConDescarte).toBe("367.5");
    expect(r.zapalloBolsa).toBe("7717.5");
  });
  it("descarte negativo o inválido se marca", () => {
    expect(validarPartidaZapallo({ ...partida("350", ""), descartePct: "-1" }).descartePct).toBeDefined();
    expect(validarPartidaZapallo({ ...partida("350", ""), descartePct: "abc" }).descartePct).toBeDefined();
  });
});

describe("Zapallo: calculadora, cuánto podés pagar (12/12/2026)", () => {
  const c = CONFIG_INICIAL_ZAPALLO;
  it("vendiendo a $ 13.000 y guardando el 10 % de la venta: hasta $ 385,19 por kg", () => {
    const r = cuantoPuedoPagar(c, "13.000", "10", "10", "")!;
    expect(r.kgPagados.toString()).toBe("23.1"); // 21 × 1,10
    expect(r.gastos.toString()).toBe("2802");
    expect(r.ganancia.toString()).toBe("1300"); // 10 % de 13.000
    expect(r.queda.toString()).toBe("8898"); // 13.000 − 2.802 − 1.300
    expect(r.maximoKg.toDecimalPlaces(2).toString()).toBe("385.19"); // 8.898 ÷ 23,1
    expect(r.alcanza).toBeNull();
  });
  it("comprobación: pagando el máximo, la bolsa cuesta $ 11.700 y te quedan $ 1.300", () => {
    const r = cuantoPuedoPagar(c, "13000", "10", "10", "")!;
    const costo = calcularZapallo({ ...partidaZapalloVacia(), productor: "X", precioPide: r.maximoKg.toString(), precioVenta: "13000" }, c);
    expect(Number(costo.costoTotal)).toBeCloseTo(11700, 6);
    expect(Number(costo.gananciaBolsa)).toBeCloseTo(1300, 6);
  });
  it("sin ganancia (0 %): queda hecho en $ 441,47; sin descarte divide por 21", () => {
    expect(cuantoPuedoPagar(c, "13000", "10", "0", "")!.maximoKg.toDecimalPlaces(2).toString()).toBe("441.47");
    expect(cuantoPuedoPagar(c, "13000", "0", "10", "")!.maximoKg.toDecimalPlaces(2).toString()).toBe(new Decimal(8898).div(21).toDecimalPlaces(2).toString());
  });
  it("si el productor pide $ 350: lo podés pagar y te sobran $ 35,19 por kg", () => {
    const r = cuantoPuedoPagar(c, "13000", "10", "10", "350")!;
    expect(r.alcanza).toBe(true);
    expect(r.sobraKg!.toDecimalPlaces(2).toString()).toBe("35.19");
    expect(r.sobraBolsa!.toDecimalPlaces(0).toString()).toBe("813"); // 35,19 × 23,1
    expect(r.ventaNecesaria!.toDecimalPlaces(2).toString()).toBe("12096.67"); // (8.085 + 2.802) ÷ 0,90
  });
  it("si pide $ 450: no alcanza; para pagarlo tenés que vender a $ 14.663,33", () => {
    const r = cuantoPuedoPagar(c, "13000", "10", "10", "450")!;
    expect(r.alcanza).toBe(false);
    expect(r.ventaNecesaria!.toDecimalPlaces(2).toString()).toBe("14663.33"); // (450 × 23,1 + 2.802) ÷ 0,9 = 13.197 ÷ 0,9
  });
  it("faltan datos o datos inválidos: no hay cuenta", () => {
    expect(cuantoPuedoPagar(c, "", "10", "10", "")).toBeNull();
    expect(cuantoPuedoPagar(c, "13000", "-1", "10", "")).toBeNull();
    expect(cuantoPuedoPagar(c, "13000", "10", "100", "")).toBeNull();
  });
});

describe("Zapallo: calculadora, precio de venta mínimo (12/12/2026)", () => {
  it("pide $ 350: la bolsa cuesta $ 10.887 y la tenés que vender a $ 12.096,67 para guardar el 10 %", () => {
    const r = precioVentaMinimo(CONFIG_INICIAL_ZAPALLO, "350", "10", "10")!;
    expect(r.costo.toString()).toBe("10887");
    expect(r.minimo.toDecimalPlaces(2).toString()).toBe("12096.67");
    expect(r.ganancia.toDecimalPlaces(2).toString()).toBe("1209.67"); // 10 % de 12.096,67
  });
});

describe("Zapallo: evaluación de partida por descarte (12/12/2026)", () => {
  it("pide $ 350 con 20 % de descarte (normal 10 %): recomendado $ 320,83", () => {
    const e = evaluarPartida(CONFIG_INICIAL_ZAPALLO, "350", "20", "10")!;
    expect(e.costoNormal.toString()).toBe("10887"); // 350 × 1,10 × 21 + 2.802
    expect(e.costoPartida.toString()).toBe("11622"); // 350 × 1,20 × 21 + 2.802
    expect(e.impactoBolsa.toString()).toBe("735");
    expect(e.impactoViaje.toString()).toBe("349860"); // 735 × 476
    expect(e.baja).toBe(true);
    expect(e.recomendado.toFixed(2)).toBe("320.83"); // 350 × 1,10 ÷ 1,20
    // con el recomendado, la bolsa cuesta lo mismo que con el descarte normal
    expect(e.recomendado.times(1.2).times(21).plus(2802).toFixed(2)).toBe("10887.00");
  });
  it("con igual o menos descarte que el normal, el recomendado es lo que pide", () => {
    const e = evaluarPartida(CONFIG_INICIAL_ZAPALLO, "350", "5", "10")!;
    expect(e.baja).toBe(false);
    expect(e.recomendado.toString()).toBe("350");
    expect(e.impactoBolsa.toString()).toBe("-367.5"); // 350 × 0,05 × 21 menos de costo
  });
  it("sin precio o con datos vacíos no calcula", () => {
    expect(evaluarPartida(CONFIG_INICIAL_ZAPALLO, "", "20", "10")).toBeNull();
    expect(evaluarPartida(CONFIG_INICIAL_ZAPALLO, "350", "", "10")).toBeNull();
  });
});
