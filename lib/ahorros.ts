export const CATEGORIAS_GASTO = [
  { key: "comida", label: "Comida" },
  { key: "luz", label: "Luz" },
  { key: "agua", label: "Agua" },
  { key: "gas", label: "Gas" },
  { key: "coche", label: "Coche" },
  { key: "gasolina", label: "Gasolina" },
  { key: "internet", label: "Internet" },
  { key: "hipoteca", label: "Hipoteca" },
  { key: "comunidad", label: "Comunidad" },
  { key: "especiales", label: "Especiales" },
  { key: "otros", label: "Otros" },
] as const;

export type CategoriaGasto = (typeof CATEGORIAS_GASTO)[number]["key"];

export const MESES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
] as const;

export type ImportesMes = Record<CategoriaGasto, number | null> & {
  ingresos: number | null;
  ahorroManual: number | null;
};

export type MesAhorroInput = ImportesMes & { anio: number; mes: number };
export type MesAhorro = MesAhorroInput & { id: string };

const aCentimos = (valor: number | null | undefined) => Math.round((valor ?? 0) * 100);

export function redondearEuros(valor: number): number {
  return Math.round(valor * 100) / 100;
}

export function calcularGastos(mes: Partial<ImportesMes>): number {
  const centimos = CATEGORIAS_GASTO.reduce(
    (suma, categoria) => suma + aCentimos(mes[categoria.key]),
    0,
  );
  return centimos / 100;
}

/** Ingresos - gastos, salvo que el mes tenga un ahorro introducido a mano. */
export function calcularAhorro(mes: Partial<ImportesMes>): number {
  if (mes.ahorroManual !== null && mes.ahorroManual !== undefined) {
    return redondearEuros(mes.ahorroManual);
  }
  return (aCentimos(mes.ingresos) - aCentimos(calcularGastos(mes))) / 100;
}

export function tieneDatos(mes: Partial<ImportesMes>): boolean {
  return (
    CATEGORIAS_GASTO.some((c) => mes[c.key] !== null && mes[c.key] !== undefined) ||
    (mes.ingresos !== null && mes.ingresos !== undefined) ||
    (mes.ahorroManual !== null && mes.ahorroManual !== undefined)
  );
}

export function ordenMes(anio: number, mes: number): number {
  return anio * 12 + (mes - 1);
}

export function nombreMes(mes: number): string {
  return MESES[mes - 1] ?? `Mes ${mes}`;
}

/** Trimestre natural (1-4) y semestre (1-2) al que pertenece el mes. */
export function trimestreDe(mes: number): number {
  return Math.ceil(mes / 3);
}
export function semestreDe(mes: number): number {
  return mes <= 6 ? 1 : 2;
}

/** Suma de ahorro por trimestre y semestre, como las columnas Q y R del Excel. */
export function acumulados(meses: MesAhorroInput[]) {
  const trimestral = new Map<string, number>();
  const semestral = new Map<string, number>();
  for (const mes of meses) {
    const centimos = aCentimos(calcularAhorro(mes));
    const t = `${mes.anio}-T${trimestreDe(mes.mes)}`;
    const s = `${mes.anio}-S${semestreDe(mes.mes)}`;
    trimestral.set(t, (trimestral.get(t) ?? 0) + centimos);
    semestral.set(s, (semestral.get(s) ?? 0) + centimos);
  }
  return {
    trimestre: (anio: number, mes: number) =>
      (trimestral.get(`${anio}-T${trimestreDe(mes)}`) ?? 0) / 100,
    semestre: (anio: number, mes: number) =>
      (semestral.get(`${anio}-S${semestreDe(mes)}`) ?? 0) / 100,
  };
}

export function resumenAnual(meses: MesAhorroInput[]) {
  const porAnio = new Map<number, { ingresos: number; gastos: number; ahorro: number; meses: number }>();
  for (const mes of meses) {
    const actual = porAnio.get(mes.anio) ?? { ingresos: 0, gastos: 0, ahorro: 0, meses: 0 };
    porAnio.set(mes.anio, {
      ingresos: actual.ingresos + aCentimos(mes.ingresos),
      gastos: actual.gastos + aCentimos(calcularGastos(mes)),
      ahorro: actual.ahorro + aCentimos(calcularAhorro(mes)),
      meses: actual.meses + 1,
    });
  }
  return Array.from(porAnio.entries())
    .sort(([a], [b]) => a - b)
    .map(([anio, v]) => ({
      anio,
      ingresos: v.ingresos / 100,
      gastos: v.gastos / 100,
      ahorro: v.ahorro / 100,
      meses: v.meses,
    }));
}

export function siguienteMes(anio: number, mes: number): { anio: number; mes: number } {
  return mes === 12 ? { anio: anio + 1, mes: 1 } : { anio, mes: mes + 1 };
}

export function ordenarMeses<T extends { anio: number; mes: number }>(meses: T[], orden: "asc" | "desc" = "asc"): T[] {
  const signo = orden === "asc" ? 1 : -1;
  return [...meses].sort((a, b) => signo * (ordenMes(a.anio, a.mes) - ordenMes(b.anio, b.mes)));
}

/** Ahorro sobre ingresos; null si no hubo ingresos. */
export function tasaAhorro(ahorro: number, ingresos: number): number | null {
  return ingresos > 0 ? ahorro / ingresos : null;
}

const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** Serie cronologica con el ahorro acumulado desde el primer mes. */
export function serieMensual(meses: MesAhorroInput[]) {
  let acumulado = 0;
  return ordenarMeses(meses).map((mes) => {
    const ahorro = calcularAhorro(mes);
    acumulado += aCentimos(ahorro);
    return {
      clave: `${mes.anio}-${String(mes.mes).padStart(2, "0")}`,
      etiqueta: `${MESES_CORTOS[mes.mes - 1]} ${String(mes.anio).slice(2)}`,
      anio: mes.anio,
      mes: mes.mes,
      ingresos: mes.ingresos ?? 0,
      gastos: calcularGastos(mes),
      ahorro,
      acumulado: acumulado / 100,
    };
  });
}

/** Total y media mensual por categoria (solo cuenta los meses con desglose). */
export function gastosPorCategoria(meses: MesAhorroInput[]) {
  const conDesglose = meses.filter((m) => CATEGORIAS_GASTO.some((c) => m[c.key] !== null));
  return CATEGORIAS_GASTO.map((c) => {
    const total = conDesglose.reduce((suma, m) => suma + aCentimos(m[c.key]), 0) / 100;
    return {
      key: c.key,
      label: c.label,
      total,
      media: conDesglose.length > 0 ? redondearEuros(total / conDesglose.length) : 0,
    };
  });
}

// ---------------------------------------------------------------------------
// Excel

export const CABECERAS_EXCEL = [
  "Año",
  "Mes",
  ...CATEGORIAS_GASTO.map((c) => c.label),
  "Ingresos",
  "Gastos",
  "Ahorro",
  "Acumulado trimestral",
  "Acumulado Semestral",
] as const;

const COL_INGRESOS = 2 + CATEGORIAS_GASTO.length;
const COL_AHORRO = COL_INGRESOS + 2;

function normalizar(raw: unknown): string {
  return String(raw ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

/** Comprueba las columnas A-N (Año, Mes, gastos e Ingresos). */
export function validarCabecerasAhorro(cabecera: unknown[] | undefined): string[] {
  if (!cabecera) return ["El archivo no tiene filas"];
  const errores: string[] = [];
  CABECERAS_EXCEL.slice(0, COL_INGRESOS + 1).forEach((esperada, i) => {
    const valor = normalizar(cabecera[i]);
    const aceptadas = i === 0 ? ["ano", "anio"] : [normalizar(esperada)];
    if (!aceptadas.includes(valor)) {
      errores.push(
        `${String.fromCharCode(65 + i)}: se esperaba "${esperada}" y hay "${String(cabecera[i] ?? "")}"`,
      );
    }
  });
  return errores;
}

function aNumero(raw: unknown): number | null {
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (typeof raw === "string" && raw.trim() !== "") {
    const n = Number(raw.replace(/\s|€/g, "").replace(",", "."));
    if (Number.isFinite(n)) return n;
  }
  return null;
}

export type FilaPreviaAhorro = {
  fila: number;
  anio?: number;
  mes?: number;
  estado: "valida" | "invalida" | "duplicada";
  motivo?: string;
  ahorroExcel?: number;
  ahorroCalculado?: number;
  manual?: boolean;
};

export type ResultadoImportacionAhorro = {
  meses: MesAhorroInput[];
  filas: FilaPreviaAhorro[];
  invalidas: number;
  duplicadas: number;
  vacias: number;
};

/**
 * Lee las filas de la hoja (cabecera incluida, valores ya calculados).
 * El año solo aparece en la primera fila de cada bloque, asi que se arrastra.
 * Los meses sin ningun importe (huecos futuros) se ignoran. Si el Ahorro del
 * Excel no coincide con Ingresos - Gastos se guarda como ahorro manual.
 */
export function parsearExcelAhorros(filas: unknown[][]): ResultadoImportacionAhorro {
  const meses: MesAhorroInput[] = [];
  const previa: FilaPreviaAhorro[] = [];
  const vistos = new Set<number>();
  let anioActual: number | undefined;
  let invalidas = 0;
  let duplicadas = 0;
  let vacias = 0;

  filas.slice(1).forEach((fila, index) => {
    const numeroFila = index + 2;
    const anioCelda = aNumero(fila[0]);
    if (anioCelda !== null && Number.isInteger(anioCelda)) anioActual = anioCelda;

    const textoMes = normalizar(fila[1]);
    const importes = fila.slice(2, COL_INGRESOS + 1).map(aNumero);
    const ahorroExcel = aNumero(fila[COL_AHORRO]);
    const sinImportes = importes.every((v) => v === null) && ahorroExcel === null;

    if (!textoMes) {
      if (!sinImportes) {
        invalidas += 1;
        previa.push({ fila: numeroFila, estado: "invalida", motivo: "Falta el mes" });
      }
      return;
    }

    const mes = MESES.findIndex((nombre) => normalizar(nombre) === textoMes) + 1;
    if (mes === 0) {
      invalidas += 1;
      previa.push({ fila: numeroFila, estado: "invalida", motivo: `Mes no reconocido: "${String(fila[1])}"` });
      return;
    }
    if (sinImportes) {
      vacias += 1;
      return;
    }
    if (anioActual === undefined) {
      invalidas += 1;
      previa.push({ fila: numeroFila, mes, estado: "invalida", motivo: "No se sabe a qué año pertenece" });
      return;
    }

    const clave = ordenMes(anioActual, mes);
    if (vistos.has(clave)) {
      duplicadas += 1;
      previa.push({ fila: numeroFila, anio: anioActual, mes, estado: "duplicada", motivo: "Mes repetido en el archivo" });
      return;
    }
    vistos.add(clave);

    const datos = Object.fromEntries(
      CATEGORIAS_GASTO.map((c, i) => [c.key, importes[i] === null ? null : redondearEuros(importes[i]!)]),
    ) as Record<CategoriaGasto, number | null>;
    const ingresos = importes[CATEGORIAS_GASTO.length];

    const base: MesAhorroInput = {
      anio: anioActual,
      mes,
      ...datos,
      ingresos: ingresos === null ? null : redondearEuros(ingresos),
      ahorroManual: null,
    };
    const calculado = calcularAhorro(base);
    const manual = ahorroExcel !== null && Math.abs(ahorroExcel - calculado) > 0.005;
    if (manual) base.ahorroManual = redondearEuros(ahorroExcel);

    meses.push(base);
    previa.push({
      fila: numeroFila,
      anio: anioActual,
      mes,
      estado: "valida",
      ahorroExcel: ahorroExcel ?? undefined,
      ahorroCalculado: calculado,
      manual,
    });
  });

  return { meses, filas: previa, invalidas, duplicadas, vacias };
}
