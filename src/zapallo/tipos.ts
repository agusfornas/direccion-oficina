// Forma de los datos de Zapallo (colecciones zconfig y zpartidas, 12/12/2026).
// Todos los números se guardan como texto ("1234.5"), igual que Lavadero y Transporte.

export interface ConfigZapallo {
  /** Kg que entran en una bolsa (ej. 21). */
  kgBolsa: string;
  /** % que se suma al precio por kg para cubrir el descarte (ej. 10). */
  descartePct: string;
  /** $ por bolsa. */
  manoObra: string;
  /** $ por bolsa. */
  costoBolsa: string;
  /** $ del flete del viaje (ej. 200.000). */
  precioFlete: string;
  /** Kg que trae el viaje (ej. 10.000): reparte el flete y da las bolsas de la partida. */
  kgViaje: string;
  /** $ por kg. */
  cargaKg: string;
  /** $ por kg. */
  descargaKg: string;
  /** $ por kg: juntar el zapallo en el campo para subirlo al camión. */
  juntadaKg: string;
  /** Tu ganancia, % de la venta (como en Lavadero). Opcional: las configuraciones viejas no lo tienen (= 10). */
  gananciaPct?: string;
}

export interface VersionConfigZapallo {
  version: number;
  creado: string;
  nota: string;
  config: ConfigZapallo;
  quien?: string | null;
}

export interface EntradaZapallo {
  productor: string;
  fecha: string;
  /** $ por kg que pide el productor. */
  precioPide: string;
  /** $ por bolsa a la que vendés (opcional: sin esto no hay ganancia). */
  precioVenta: string;
  /** % de descarte de esta partida. Vacío = el de Configuración. */
  descartePct?: string;
  notas: string;
}

export interface ResultadoZapallo {
  kgBolsa: string;
  /** % de descarte usado en la cuenta (el de la partida o, si está vacío, el de Configuración). */
  descartePct: string;
  /** Precio por kg con el descarte sumado. */
  precioConDescarte: string;
  /** Zapallo de una bolsa: precio con descarte × kg de la bolsa. */
  zapalloBolsa: string;
  manoObra: string;
  costoBolsa: string;
  flete: string;
  carga: string;
  descarga: string;
  juntada: string;
  gastos: string;
  /** Costo de la bolsa terminada: zapallo + gastos. */
  costoTotal: string;
  /** Bolsas que salen del viaje (kg del viaje ÷ kg por bolsa, enteras). */
  bolsas: string;
  gananciaBolsa: string | null;
  gananciaTotal: string | null;
}

export interface PartidaZapallo {
  id: number;
  numero: number;
  creado: string;
  actualizado: string;
  configVersion: number;
  config: ConfigZapallo;
  input: EntradaZapallo;
  resultado: ResultadoZapallo;
  eliminado: boolean;
  auditoria: { accion: "crear" | "modificar" | "eliminar"; fecha: string; quien: string | null }[];
  rev?: number;
}
