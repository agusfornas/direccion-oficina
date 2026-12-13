// Calculadora de Zapallo (12/12/2026; tres herramientas desde el 13/12/2026).
// Arriba "Datos de la cuenta" compartidos: kg por bolsa, descarte habitual, precio de venta por bolsa
// (no está en Configuración: arranca vacío), tu ganancia, flete y kg del viaje. Vienen de Configuración
// y se pueden cambiar solo para simular: Configuración y Nueva partida no cambian. Herramientas:
//   #z-calculadora-venta       Precio de venta: con lo que le pagás al productor, a cuánto vender la bolsa
//   #z-calculadora-maximo      Precio máximo al productor: partida normal (descarte habitual)
//   #z-calculadora-evaluacion  Evaluación de partida: descarte real en kg; al productor se le pagan solo
//                              los kg aprovechables
import { useEffect, useMemo, useState } from "react";
import { IconoBilletera, IconoCalculadora, IconoDatos, IconoDescarte } from "../../comun/IconosCalculadora";
import { leerEscrito, numeroFijo, numeroOCero, plata, type Decimal } from "../../comun/numeros";
import { Campo, Cargando, mensajeDe, Numero, useHash } from "../../comun/ui";
import { calcularZapallo, cuantoPuedoPagar, evaluarPartida, gananciaDe, precioVentaMinimo } from "../calculo";
import * as datos from "../datos";
import type { ConfigZapallo } from "../tipos";

const HERRAMIENTAS = { venta: "Precio de venta", maximo: "Precio máximo al productor", evaluacion: "Evaluación de partida" } as const;
type Sub = keyof typeof HERRAMIENTAS;

export function CalculadoraZapallo() {
  const [config, setConfig] = useState<ConfigZapallo | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Datos compartidos. null = el de Configuración.
  const [kgBolsa, setKgBolsa] = useState<string | null>(null);
  const [descarte, setDescarte] = useState<string | null>(null);
  const [flete, setFlete] = useState<string | null>(null);
  const [kgViaje, setKgViaje] = useState<string | null>(null);
  const [ganancia, setGanancia] = useState<string | null>(null);
  const [venta, setVenta] = useState("");
  const [editando, setEditando] = useState(false);
  // Precio de venta
  const [pagado, setPagado] = useState("");
  // Precio máximo: arranca con los de Datos de la cuenta; si los cambiás acá, quedan solo acá (null = el de Datos)
  const [ventaMax, setVentaMax] = useState<string | null>(null);
  const [ganMax, setGanMax] = useState<string | null>(null);
  // Evaluación de partida
  const [pide, setPide] = useState("");
  const [descKg, setDescKg] = useState("");
  const hash = useHash();
  const resto = hash.replace(/^#\/?z-calculadora-?/, "");
  const sub: Sub | "" = resto in HERRAMIENTAS ? (resto as Sub) : "";

  useEffect(() => {
    datos
      .configActual()
      .then((v) => setConfig(v.config))
      .catch((e) => setError(mensajeDe(e)));
  }, []);

  const kgUsado = kgBolsa ?? config?.kgBolsa ?? "";
  const descUsado = descarte ?? config?.descartePct ?? "";
  const fleteUsado = flete ?? config?.precioFlete ?? "";
  const kgViajeUsado = kgViaje ?? config?.kgViaje ?? "";
  const ganUsada = ganancia ?? (config ? gananciaDe(config) : "");
  // La configuración con los datos de la cuenta (solo para la calculadora).
  const cfg = useMemo(() => {
    if (!config) return null;
    const n = (t: string, original: string) => leerEscrito(t)?.toString() ?? original;
    return {
      ...config,
      kgBolsa: n(kgUsado, config.kgBolsa),
      precioFlete: n(fleteUsado, config.precioFlete),
      kgViaje: n(kgViajeUsado, config.kgViaje),
    };
  }, [config, kgUsado, fleteUsado, kgViajeUsado]);
  const minimo = useMemo(() => (cfg ? precioVentaMinimo(cfg, pagado, descUsado, ganUsada) : null), [cfg, pagado, descUsado, ganUsada]);
  const ventaMaxUsada = ventaMax ?? venta;
  const ganMaxUsada = ganMax ?? ganUsada;
  const maximo = useMemo(() => (cfg ? cuantoPuedoPagar(cfg, ventaMaxUsada, descUsado, ganMaxUsada, "") : null), [cfg, ventaMaxUsada, descUsado, ganMaxUsada]);
  const evaluacion = useMemo(() => (cfg ? evaluarPartida(cfg, pide, descKg, venta, ganUsada) : null), [cfg, pide, descKg, venta, ganUsada]);
  if (!config || !cfg) return <Cargando error={error} />;

  const $ = (v: Decimal | string | number, dec = 2) => plata(v.toString(), dec);
  const num = (t: string, dec = 1) => numeroFijo(leerEscrito(t)?.toString() ?? "0", dec).replace(/,0+$/, "");
  const ent = (v: Decimal) => numeroFijo(v.toString(), 0);
  const pct = (v: Decimal) => `${numeroFijo(v.toString(), 1).replace(/,0$/, "")} %`;
  const ventaNum = leerEscrito(venta);
  const resumen =
    `${num(kgUsado)} kg por bolsa · ${num(descUsado)} % descarte · ` +
    (ventaNum?.gt(0) ? `Venta ${plata(ventaNum.toString(), 0)} por bolsa · ` : "") +
    `Ganancia ${num(ganUsada)} % · Flete ${plata(cfg.precioFlete, 0)}`;
  const faltaVenta = (texto: string) => (
    <div className="aviso info">
      {`${texto} `}
      <a href="#z-calculadora" onClick={() => setEditando(true)}>
        Datos de la cuenta
      </a>
      .
    </div>
  );
  const descKgNum = leerEscrito(descKg);
  const ingresadosNum = leerEscrito(kgViajeUsado);
  const errorDescKg =
    descKg.trim() === ""
      ? undefined
      : descKgNum === null || descKgNum.lt(0)
        ? "Kilos inválidos."
        : ingresadosNum && descKgNum.gt(ingresadosNum)
          ? `No puede ser más que los ${num(kgViajeUsado, 0)} kg ingresados.`
          : undefined;
  const campos = (
    <div className="grid g2 mt">
      <Campo label="Kg por bolsa">{(id) => <Numero id={id} value={kgUsado} onChange={setKgBolsa} suf="kg" />}</Campo>
      <Campo label="Descarte habitual">{(id) => <Numero id={id} value={descUsado} onChange={setDescarte} suf="%" />}</Campo>
      <Campo label="Precio de venta por bolsa">{(id) => <Numero id={id} value={venta} onChange={setVenta} pre="$" suf="/bolsa" placeholder="0" />}</Campo>
      <Campo label="Tu ganancia">{(id) => <Numero id={id} value={ganUsada} onChange={setGanancia} suf="% de la venta" />}</Campo>
      <Campo label="Flete del viaje">{(id) => <Numero id={id} value={fleteUsado} onChange={setFlete} pre="$" suf="/viaje" />}</Campo>
      <Campo label="Kg del viaje" ayuda="Kilos que ingresan por viaje.">
        {(id) => <Numero id={id} value={kgViajeUsado} onChange={setKgViaje} suf="kg" />}
      </Campo>
    </div>
  );
  const herramienta = (href: string, icono: React.ReactNode, t: string, d: string) => (
    <a className="calc-herramienta" href={href}>
      {icono}
      <span className="tx">
        <span className="t">{t}</span>
        <span className="d">{d}</span>
      </span>
      <span className="ch" aria-hidden="true">
        ›
      </span>
    </a>
  );

  if (sub === "")
    return (
      <>
        <div className="page-head">
          <div>
            <h1>Calculadora</h1>
          </div>
        </div>
        <div className="calc-datos">
          <div className="calc-datos-head">
            <IconoDatos />
            <h2>Datos de la cuenta</h2>
            <span className="calc-compartidos">Compartidos</span>
          </div>
          <p className="calc-datos-resumen">{resumen}</p>
          <p className="calc-datos-nota">Valores de Configuración. Podés editarlos para tus simulaciones: Configuración no cambia.</p>
          {editando ? (
            <>
              {campos}
              <button type="button" className="btn primary mt" onClick={() => setEditando(false)}>
                Listo
              </button>
            </>
          ) : (
            <button type="button" className="btn calc-editar" onClick={() => setEditando(true)}>
              Editar datos
            </button>
          )}
        </div>
        <div className="inicio-cap calc-cap">Herramientas</div>
        <div className="calc-herramientas">
          {herramienta("#z-calculadora-venta", <IconoCalculadora />, HERRAMIENTAS.venta, "A cuánto vender la bolsa según lo que pagás.")}
          {herramienta("#z-calculadora-maximo", <IconoBilletera />, HERRAMIENTAS.maximo, "Cuánto podés pagar en una partida normal.")}
          {herramienta("#z-calculadora-evaluacion", <IconoDescarte />, HERRAMIENTAS.evaluacion, "Cuánto vale una partida con mucho descarte.")}
        </div>
      </>
    );

  const ev = evaluacion;
  const ep = ev?.precio ?? null;
  return (
    <>
      <div className="page-head">
        <div>
          <a href="#z-calculadora" className="btn sm ghost" style={{ marginLeft: -10 }}>
            ← Calculadora
          </a>
          <h1>{HERRAMIENTAS[sub]}</h1>
          <p>
            {resumen} · <a href="#z-calculadora">Cambiar datos</a>
          </p>
        </div>
      </div>

      {sub === "venta" && (
        <>
          <div className="card">
            <Campo label="Precio pagado al productor" ayuda={`Por kg. Se le suma el ${num(descUsado)} % de descarte habitual.`}>
              {(id) => <Numero id={id} value={pagado} onChange={setPagado} pre="$" suf="/kg" placeholder="0" />}
            </Campo>
          </div>
          {!minimo ? (
            <div className="aviso info">Cargá el precio que le pagás al productor.</div>
          ) : (
            <>
              <div className="card">
                <div className="calc-head">
                  <h2>Precio mínimo de venta</h2>
                  <span className="sub">{`Cubre todos los costos y tu ${num(ganUsada)} % de ganancia`}</span>
                </div>
                <div className="calc-grande">
                  {$(minimo.minimo)} <small>/ bolsa</small>
                </div>
                <p className="calc-nota2">{`Costo total por bolsa: ${$(minimo.costo)}. Tu ganancia: ${$(minimo.ganancia)} por bolsa.`}</p>
              </div>
              <div className="card">
                <details>
                  <summary>Cómo se calcula</summary>
                  <div className="resumen-cuerpo calc-como">
                    <p>
                      <b>1. Costo de la bolsa</b>
                    </p>
                    <ul>
                      <li>{`Zapallo: ${$(pagado)} + ${num(descUsado)} % de descarte = ${$(minimo.r.precioConDescarte)} × ${num(kgUsado, 2)} kg = ${$(minimo.r.zapalloBolsa)}`}</li>
                      <li>{`Mano de obra: ${$(minimo.r.manoObra)}`}</li>
                      <li>{`Bolsa: ${$(minimo.r.costoBolsa)}`}</li>
                      <li>{`Flete: ${$(cfg.precioFlete, 0)} ÷ ${num(cfg.kgViaje, 0)} kg × ${num(kgUsado, 2)} kg = ${$(minimo.r.flete)}`}</li>
                      <li>{`Carga: ${$(cfg.cargaKg)} × ${num(kgUsado, 2)} kg = ${$(minimo.r.carga)}`}</li>
                      <li>{`Descarga: ${$(cfg.descargaKg)} × ${num(kgUsado, 2)} kg = ${$(minimo.r.descarga)}`}</li>
                      <li>{`Juntada: ${$(cfg.juntadaKg)} × ${num(kgUsado, 2)} kg = ${$(minimo.r.juntada)}`}</li>
                      <li>
                        <b>{`Costo total: ${$(minimo.costo)}`}</b>
                      </li>
                    </ul>
                    <p>
                      <b>2. Precio mínimo de venta</b>
                    </p>
                    <ul>
                      <li>{`Tu ganancia es el ${num(ganUsada)} % de la venta: el costo es el otro ${pct(
                        numeroOCero(leerEscrito(ganUsada)?.toString() ?? "0")
                          .neg()
                          .plus(100),
                      )}.`}</li>
                      <li>
                        {`${$(minimo.costo)} ÷ ${numeroFijo(
                          numeroOCero(leerEscrito(ganUsada)?.toString() ?? "0")
                            .div(100)
                            .neg()
                            .plus(1)
                            .toString(),
                          2,
                        )} = `}
                        <b>{`${$(minimo.minimo)} por bolsa`}</b>
                      </li>
                    </ul>
                  </div>
                </details>
              </div>
            </>
          )}
        </>
      )}

      {sub === "maximo" && (
        <>
          <div className="card">
            <div className="grid g2">
              <Campo label="Tu precio de venta" ayuda="Por bolsa. Viene de Datos de la cuenta; si lo cambiás acá, queda solo acá.">
                {(id) => <Numero id={id} value={ventaMaxUsada} onChange={setVentaMax} pre="$" suf="/bolsa" placeholder="0" />}
              </Campo>
              <Campo label="Tu ganancia" ayuda="% de la venta. Viene de Datos de la cuenta; si la cambiás acá, queda solo acá.">
                {(id) => <Numero id={id} value={ganMaxUsada} onChange={setGanMax} suf="% de la venta" />}
              </Campo>
            </div>
          </div>
          {!maximo ? (
            <div className="aviso info">Cargá tu precio de venta por bolsa.</div>
          ) : (
            <div className="card">
              <div className="calc-head">
                <h2>Precio máximo por kg</h2>
                <span className="sub">Lo más que le podés pagar al productor</span>
              </div>
              <div className="calc-grande">
                {$(maximo.maximoKg)} <small>/ kg</small>
              </div>
              <p className="calc-nota2">{`Cubre todos los costos y tu ${num(ganMaxUsada)} % de la venta (${$(maximo.ganancia, 0)} por bolsa).`}</p>
            </div>
          )}
          <ComoCalculaMaximo cfg={cfg} descarte={descUsado} ganancia={ganMaxUsada} maximo={maximo} />
        </>
      )}

      {sub === "evaluacion" && (
        <>
          <div className="card">
            <div className="grid g2">
              <Campo label="Precio solicitado" ayuda="Opcional. Por kg aprovechable.">
                {(id) => <Numero id={id} value={pide} onChange={setPide} pre="$" suf="/kg" placeholder="0" />}
              </Campo>
              <Campo label="Kilos de descarte" ayuda={`De ${num(kgViajeUsado, 0)} kg ingresados.`} error={errorDescKg}>
                {(id) => <Numero id={id} value={descKg} onChange={setDescKg} suf="kg" placeholder="0" invalido={!!errorDescKg} />}
              </Campo>
            </div>
          </div>
          {!ev ? (
            !errorDescKg && <div className="aviso info">Cargá los kilos de descarte.</div>
          ) : (
            <>
              <div className="card">
                {ep && (
                  <>
                    <div className="calc-head">
                      <h2>Precio máximo al productor</h2>
                      <span className="sub">{`Por kg aprovechable, conservando tu ${num(ganUsada)} % de ganancia`}</span>
                    </div>
                    <div className="calc-grande">
                      {$(ep.maximoKg.gt(0) ? ep.maximoKg : 0)} <small>/ kg</small>
                    </div>
                    {!ep.maximoKg.gt(0) ? (
                      <p className="calc-no mt-s">Con este rendimiento la partida no cubre los costos.</p>
                    ) : ep.diferencia && ep.diferencia.gt(0) ? (
                      <p className="calc-no mt-s">{`Pide ${$(ev.pide!)}: hay que descontarle ${$(ep.diferencia)} por kg.`}</p>
                    ) : ep.diferencia ? (
                      <p className="calc-si mt-s">{`Podés pagar los ${$(ev.pide!)} que pide (sobran ${$(ep.diferencia.neg())} por kg).`}</p>
                    ) : null}
                    <p className="calc-nota2">
                      {ep.gananciaConPide && ev.pagoProductor
                        ? `Pagando ${$(ev.pide!)}: ${ep.gananciaConPide.gte(0) ? "ganás" : "perdés"} ${$(ep.gananciaConPide.abs(), 0)} por bolsa (${pct(ep.gananciaPctConPide!)} de la venta), ${$(ep.gananciaPartidaConPide!.abs(), 0)} en la partida. Al productor: ${$(ev.pagoProductor, 0)} por ${ent(ev.aprovechables)} kg.`
                        : ep.maximoKg.gt(0)
                          ? `Pagando el máximo ganás tu ${num(ganUsada)} %: ${$(ep.ganancia, 0)} por bolsa, ${$(ep.gananciaPartida, 0)} en la partida.`
                          : ""}
                    </p>
                  </>
                )}
                <div className={ep ? "kpis mt" : "kpis"}>
                  <div className="kpi">
                    <div className="t">Descarte real</div>
                    <div className="v">{pct(ev.descartePct)}</div>
                  </div>
                  <div className="kpi">
                    <div className="t">Kg aprovechables</div>
                    <div className="v">{ent(ev.aprovechables)}</div>
                  </div>
                  <div className="kpi">
                    <div className="t">Bolsas completas</div>
                    <div className="v">{ent(ev.bolsas)}</div>
                  </div>
                  <div className="kpi">
                    <div className="t">Precio solicitado</div>
                    <div className="v">{ev.pide ? $(ev.pide) : "—"}</div>
                  </div>
                </div>
              </div>
              {!ep && faltaVenta("Para calcular el precio máximo hace falta el precio de venta por bolsa en")}
              {ep && (
                <div className="card">
                  <details>
                    <summary>Cómo se calcula</summary>
                    <div className="resumen-cuerpo calc-como">
                      <p>
                        <b>1. Rendimiento</b>
                      </p>
                      <ul>
                        <li>{`${ent(ev.ingresados)} kg ingresados − ${ent(ev.descartados)} kg de descarte = ${ent(ev.aprovechables)} kg aprovechables`}</li>
                        <li>{`${ent(ev.aprovechables)} kg ÷ ${num(kgUsado, 2)} kg = ${ent(ev.bolsas)} bolsas completas`}</li>
                        <li>{`Cada bolsa usa ${numeroFijo(ep.kgIngresadosBolsa.toString(), 2)} kg de los ingresados (${num(kgUsado, 2)} × ${ent(ev.ingresados)} ÷ ${ent(ev.aprovechables)})`}</li>
                      </ul>
                      <p>
                        <b>2. Gastos por bolsa</b>
                      </p>
                      <ul>
                        <li>{`Mano de obra: ${$(ep.manoObra)}`}</li>
                        <li>{`Bolsa: ${$(ep.costoBolsa)}`}</li>
                        <li>{`Flete: ${$(cfg.precioFlete, 0)} ÷ ${ent(ev.ingresados)} kg × ${numeroFijo(ep.kgIngresadosBolsa.toString(), 2)} kg = ${$(ep.flete)}`}</li>
                        <li>{`Carga: ${$(cfg.cargaKg)} × ${num(kgUsado, 2)} kg = ${$(ep.carga)}`}</li>
                        <li>{`Descarga: ${$(cfg.descargaKg)} × ${num(kgUsado, 2)} kg = ${$(ep.descarga)}`}</li>
                        <li>{`Juntada: ${$(cfg.juntadaKg)} × ${num(kgUsado, 2)} kg = ${$(ep.juntada)}`}</li>
                        <li>
                          <b>{`Total: ${$(ep.gastos)}`}</b>
                        </li>
                      </ul>
                      <p>
                        <b>3. Precio máximo por kg aprovechable</b>
                      </p>
                      <ul>
                        <li>{`Tu ganancia: ${num(ganUsada)} % de ${$(ep.venta, 0)} = ${$(ep.ganancia)}`}</li>
                        <li>{`${$(ep.venta, 0)} − ${$(ep.gastos)} − ${$(ep.ganancia)} = ${$(ep.queda)} para el zapallo de la bolsa`}</li>
                        <li>
                          {`${$(ep.queda)} ÷ ${num(kgUsado, 2)} kg = `}
                          <b>{`${$(ep.maximoKg)} por kg`}</b>
                        </li>
                        <li>Al productor se le pagan solo los kg aprovechables.</li>
                      </ul>
                    </div>
                  </details>
                </div>
              )}
            </>
          )}
        </>
      )}
    </>
  );
}

/** "Cómo se calcula" del Precio máximo: siempre a la vista; con los números si ya cargaste la venta. */
function ComoCalculaMaximo({
  cfg,
  descarte,
  ganancia,
  maximo,
}: {
  cfg: ConfigZapallo;
  descarte: string;
  ganancia: string;
  maximo: ReturnType<typeof cuantoPuedoPagar>;
}) {
  const d = leerEscrito(descarte)?.toString() ?? "0";
  const r = calcularZapallo(
    {
      productor: "",
      fecha: "",
      precioPide: "0",
      precioVenta: "",
      descartePct: d,
      notas: "",
    },
    cfg,
  );
  const $ = (v: Decimal | string, dec = 2) => plata(v.toString(), dec);
  const n = (v: Decimal | string, dec = 2) => numeroFijo(v.toString(), dec).replace(/,0+$/, "");
  const kg = n(r.kgBolsa);
  const kgPagados = numeroOCero(r.kgBolsa).times(numeroOCero(d).div(100).plus(1));
  const gan = n(leerEscrito(ganancia)?.toString() ?? "0");
  return (
    <div className="card">
      <details>
        <summary>Cómo se calcula</summary>
        <div className="resumen-cuerpo calc-como">
          <p>
            <b>1. Kilos que pagás por bolsa</b>
          </p>
          <ul>
            <li>{`${kg} kg de la bolsa + ${n(d)} % de descarte: ${kg} × ${numeroFijo(numeroOCero(d).div(100).plus(1).toString(), 2)} = ${numeroFijo(kgPagados.toString(), 2)} kg`}</li>
          </ul>
          <p>
            <b>2. Gastos por bolsa</b>
          </p>
          <ul>
            <li>{`Mano de obra: ${$(r.manoObra)}`}</li>
            <li>{`Bolsa: ${$(r.costoBolsa)}`}</li>
            <li>{`Flete: ${$(cfg.precioFlete, 0)} ÷ ${n(cfg.kgViaje, 0)} kg × ${kg} kg = ${$(r.flete)}`}</li>
            <li>{`Carga: ${$(cfg.cargaKg)} × ${kg} kg = ${$(r.carga)}`}</li>
            <li>{`Descarga: ${$(cfg.descargaKg)} × ${kg} kg = ${$(r.descarga)}`}</li>
            <li>{`Juntada: ${$(cfg.juntadaKg)} × ${kg} kg = ${$(r.juntada)}`}</li>
            <li>
              <b>{`Total de gastos: ${$(r.gastos)}`}</b>
            </li>
          </ul>
          <p>
            <b>3. Tu ganancia</b>
          </p>
          <ul>
            <li>{maximo ? `${gan} % de ${$(maximo.venta, 0)} = ${$(maximo.ganancia)}` : `${gan} % de tu precio de venta.`}</li>
          </ul>
          <p>
            <b>4. Lo que queda para el zapallo</b>
          </p>
          <ul>
            <li>
              {maximo
                ? `${$(maximo.venta, 0)} − ${$(maximo.gastos)} − ${$(maximo.ganancia)} = ${$(maximo.queda)}`
                : `Precio de venta − ${$(r.gastos)} de gastos − tu ganancia.`}
            </li>
          </ul>
          <p>
            <b>5. Precio máximo por kilo</b>
          </p>
          <ul>
            <li>
              {maximo ? (
                <>
                  {`${$(maximo.queda)} ÷ ${numeroFijo(maximo.kgPagados.toString(), 2)} kg = `}
                  <b>{`${$(maximo.maximoKg)} por kilo`}</b>
                </>
              ) : (
                `Lo que queda ÷ ${numeroFijo(kgPagados.toString(), 2)} kg.`
              )}
            </li>
          </ul>
          {!maximo && <p>Cargá tu precio de venta y la cuenta aparece con tus números.</p>}
        </div>
      </details>
    </div>
  );
}
