// Pruebas de la cuenta de Zapallo, con el ejemplo del dueño (12/12/2026).
import { describe, expect, it } from "vitest";
import { calcularZapallo, CONFIG_INICIAL_ZAPALLO, partidaZapalloVacia } from "./calculo";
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
