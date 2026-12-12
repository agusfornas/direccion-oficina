// Lectura y guardado de Zapallo (en el servidor, ver servidor/).
//
// Colecciones:
//   zconfig/v1, v2…      versiones de la configuración
//   zpartidas/z1, z2…    partidas (al eliminar se marcan con eliminado: true)
import { ahora } from "../comun/fechas";
import { crearNumerado, crearSiNoExiste, ErrorApp, guardarSinPisar, leerColeccion, leerDocumento, quienSoy } from "../comun/servidor";
import { calcularZapallo, CONFIG_INICIAL_ZAPALLO } from "./calculo";
import type { ConfigZapallo, EntradaZapallo, PartidaZapallo, VersionConfigZapallo } from "./tipos";
import { limpiarConfigZapallo, limpiarPartidaZapallo, validarConfigZapallo, validarPartidaZapallo } from "./validar";

const revisar = (errores: Record<string, string>) => {
  if (Object.keys(errores).length) throw new ErrorApp("Revisá los campos marcados.", errores);
};

export async function configActual(): Promise<VersionConfigZapallo> {
  const vs = await leerColeccion<VersionConfigZapallo>("zconfig");
  if (vs.length) return vs.sort((a, b) => b.version - a.version)[0];
  const v1: VersionConfigZapallo = {
    version: 1, creado: ahora(), nota: "Configuración inicial", config: { ...CONFIG_INICIAL_ZAPALLO }, quien: await quienSoy(),
  };
  try {
    return await crearSiNoExiste("zconfig", "v1", v1);
  } catch {
    return (await leerColeccion<VersionConfigZapallo>("zconfig")).sort((a, b) => b.version - a.version)[0] ?? v1;
  }
}

export async function guardarConfig(form: ConfigZapallo, versionAlAbrir?: number): Promise<VersionConfigZapallo> {
  const c = limpiarConfigZapallo(form);
  revisar(validarConfigZapallo(c));
  const actual = await configActual();
  const otraPersona = (n: number) =>
    new ErrorApp(`Otra persona guardó la versión ${n} de la configuración mientras editabas. Recargá la pantalla para verla y repetí tu cambio.`);
  if (versionAlAbrir !== undefined && actual.version !== versionAlAbrir) throw otraPersona(actual.version);
  if (JSON.stringify(c) === JSON.stringify(limpiarConfigZapallo(actual.config))) return actual;
  const v: VersionConfigZapallo = { version: actual.version + 1, creado: ahora(), nota: "", config: c, quien: await quienSoy() };
  try {
    return await crearSiNoExiste("zconfig", `v${v.version}`, v);
  } catch (e) {
    if (e instanceof ErrorApp && e.estado === 409) throw otraPersona(v.version);
    throw e;
  }
}

export async function partidas(): Promise<PartidaZapallo[]> {
  return (await leerColeccion<PartidaZapallo>("zpartidas"))
    .filter((p) => !p.eliminado)
    .sort((a, b) => b.input.fecha.localeCompare(a.input.fecha) || b.id - a.id);
}

export async function partida(id: number): Promise<PartidaZapallo | null> {
  const p = await leerDocumento<PartidaZapallo>("zpartidas", `z${id}`);
  return p && !p.eliminado ? p : null;
}

export async function crearPartida(entrada: EntradaZapallo): Promise<PartidaZapallo> {
  const e = limpiarPartidaZapallo(entrada);
  revisar(validarPartidaZapallo(e));
  const [cfg, quien] = await Promise.all([configActual(), quienSoy()]);
  const cuando = ahora();
  return crearNumerado<PartidaZapallo>("zpartidas", "z", false, {
    id: 0, numero: 0, creado: cuando, actualizado: cuando,
    configVersion: cfg.version, config: { ...cfg.config },
    input: e, resultado: calcularZapallo(e, cfg.config), eliminado: false,
    auditoria: [{ accion: "crear", fecha: cuando, quien }],
  });
}

export async function eliminarPartida(id: number, revAlAbrir: number | undefined) {
  const quien = await quienSoy();
  await guardarSinPisar<PartidaZapallo>("zpartidas", `z${id}`, revAlAbrir, (p) => {
    const cuando = ahora();
    return { ...p, eliminado: true, actualizado: cuando, auditoria: [...(p.auditoria ?? []), { accion: "eliminar", fecha: cuando, quien }] };
  });
}
