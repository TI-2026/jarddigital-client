import { useRef, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, LineChart as LineChartIcon, Search } from "lucide-react";
import {
  Bar, BarChart, CartesianGrid, Cell, LabelList, ReferenceLine,
  Legend, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { api } from "@/api/axios";
import { useAuth } from "@/features/auth/context/useAuth";
import { useEvolucionMensual } from "../hooks/useAnalytics";
import { ESTADO_SOT_OPTIONS, type EstadoSOT } from "../types/analytics.types";

const meses = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
const mesesLargos = ["enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const control = "h-10 min-w-0 rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary";
const acento = "#06c9df";

type DetallePropio = "pendientes" | "r1_impagos";
type VentaDetalle = { id: number; codigo_sot: string | null; fecha: string; estado: string | null };

type EstadoAsesor = "activos" | "inactivos" | "todos";
type Grupo = {
  id: number;
  id_sucursal: number;
  nombre_sucursal: string;
  id_modalidad: number;
  nombre_modalidad: string;
  grupo: number;
};
type Asesor = { id: number; nombre: string; canal: string; fechaIngreso?: string | null; ventas: number[]; pagadas: number[]; evaluables: number[]; pagadosEvaluables: number[]; corte: number[] };

const formatoPorcentaje = new Intl.NumberFormat("es-PE", {
  style: "percent", maximumFractionDigits: 1,
});

function resumenR1(pagadas: number, instaladas: number) {
  const porcentaje = instaladas > 0 ? formatoPorcentaje.format(pagadas / instaladas) : "—";
  return `R1: ${pagadas} · ${porcentaje}`;
}

type EstadoIndicador = "verde" | "amarillo" | "rojo";

const estilosIndicador: Record<EstadoIndicador, string> = {
  verde: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  amarillo: "bg-amber-500/15 text-amber-800 dark:text-amber-300",
  rojo: "bg-red-500/15 text-red-700 dark:text-red-300",
};

function evaluarR1(instaladas: number, metaMensual: number, evaluables: number, pagadas: number) {
  const impagas = evaluables - pagadas;
  const pendientes = instaladas - evaluables;
  const limiteR1 = instaladas >= metaMensual ? 15 : 0;
  const r1: EstadoIndicador = evaluables === 0 ? "amarillo"
    : impagas * 100 > evaluables * limiteR1 ? "rojo" : "verde";
  return { r1, impagas, pendientes, limiteR1 };
}

function evaluarPermanencia(
  instaladasActual: number, metaAlCorte: number, cierreMes: boolean,
  instaladasAnterior: number, metaMensual: number, evaluables: number, pagadas: number,
) {
  const faltan = Math.max(0, metaAlCorte - instaladasActual);
  const produccion: EstadoIndicador = faltan === 0 ? "verde" : faltan === 1 && !cierreMes ? "amarillo" : "rojo";
  const { r1, impagas, pendientes, limiteR1 } = evaluarR1(
    instaladasAnterior, metaMensual, evaluables, pagadas,
  );
  const motivoProduccion = `${instaladasActual} de ${metaAlCorte} al corte${faltan ? ` · faltan ${faltan}` : ""}`;
  const detalleR1 = evaluables > 0
    ? `${impagas} de ${evaluables} R1 impagos · ${formatoPorcentaje.format(impagas / evaluables)}`
    : "Sin R1 evaluables";
  const motivoR1 = [
    detalleR1,
    `Límite ${limiteR1} %`,
    pendientes > 0 ? `${pendientes} por evaluar` : "",
  ].filter(Boolean).join(" · ");
  const conclusion = produccion === "rojo" && r1 === "rojo" ? "Revisión prioritaria de permanencia"
    : produccion === "rojo" && r1 === "amarillo" ? "Recuperar producción y revisar R1 al cumplir el corte"
    : produccion === "rojo" ? "Priorizar recuperación comercial"
    : r1 === "rojo" ? "Priorizar seguimiento de pagos"
    : r1 === "amarillo" ? "R1 pendiente de evaluación"
    : produccion === "amarillo" ? "Cerca de la meta al corte"
    : "Cumple ambos indicadores";
  const r1Provisional = pendientes > 0 && (r1 === "verde" || r1 === "rojo");
  return { produccion, r1, motivoProduccion, motivoR1, conclusion, r1Provisional, impagas, pendientes, limiteR1 };
}

function calcularMetaAlCorte(metaMensual: number, diasMes: number, diaCorte: number, diaIngreso: number) {
  return Math.ceil(metaMensual * Math.max(0, diaCorte - diaIngreso + 1) / diasMes);
}

function Filtro({ label, children }: { label: string; children: ReactNode }) {
  return <label className="grid min-w-0 gap-1.5 text-sm font-medium">{label}{children}</label>;
}

export const EvolucionMensualAsesores = () => {
  const { user } = useAuth();
  const vistaPersonal = user?.rol?.codigo === "ASESOR";
  const mostrarOrigen = user?.rol?.codigo !== "SUPERVISOR" && !vistaPersonal;
  const [anioActual, mesActual, diaActual] = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Lima", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date()).split("-").map(Number);
  const [anio, setAnio] = useState(anioActual);
  const [periodo, setPeriodo] = useState(3);
  const [sede, setSede] = useState("");
  const [canal, setCanal] = useState("");
  const [grupo, setGrupo] = useState("");
  const [estado, setEstado] = useState<EstadoSOT>("ATENDIDO");
  const [activos, setActivos] = useState<EstadoAsesor>("activos");
  const [busqueda, setBusqueda] = useState("");
  const [orden, setOrden] = useState("ultimo");
  const [seleccion, setSeleccion] = useState<number[]>([]);
  const [comparar, setComparar] = useState(false);
  const [detalle, setDetalle] = useState<DetallePropio | null>(null);
  const dialogo = useRef<HTMLDialogElement>(null);
  const listaDetalle = useQuery({
    queryKey: ["mi-evolucion-detalle", user?.id, detalle],
    enabled: vistaPersonal && Boolean(detalle),
    queryFn: async () => (await api.get<VentaDetalle[]>("/analytics/barras-rendimiento/", {
      params: { detalle },
    })).data,
  });

  function abrirDetalle(tipo: DetallePropio) {
    setDetalle(tipo);
    dialogo.current?.showModal();
  }

  const mostrarR1 = estado === "ATENDIDO";
  const abierto = anio === anioActual;
  const ultimoMes = abierto ? mesActual : 12;
  const columnas = Array.from({ length: Math.min(periodo, ultimoMes) }, (_, i) =>
    Math.max(1, ultimoMes - periodo + 1) + i,
  );

  const opciones = useQuery({
    queryKey: ["core", "grupos-rendimiento"],
    enabled: mostrarOrigen,
    queryFn: async () => (await api.get<Grupo[]>("/core/sucursales-modalidades/")).data,
  });
  const grupos = opciones.data ?? [];
  const gruposSede = grupos.filter((item) => !sede || String(item.id_sucursal) === sede);
  const sedes = new Map(grupos.map((item) => [item.id_sucursal, item.nombre_sucursal]));
  const canales = new Map(gruposSede.map((item) => [item.id_modalidad, item.nombre_modalidad]));
  const gruposCanal = gruposSede.filter((item) => !canal || String(item.id_modalidad) === canal);
  const params = {
    anio, estado_sot: estado,
    filtro_activo: vistaPersonal ? "todos" as const : activos,
    id_asesor: vistaPersonal ? user?.id : undefined,
    id_sucursal: mostrarOrigen && sede ? Number(sede) : undefined,
    id_modalidad: mostrarOrigen && canal ? Number(canal) : undefined,
    id_grupo: mostrarOrigen && grupo ? Number(grupo) : undefined,
    dia_corte: abierto ? diaActual : undefined,
  };
  const reporte = useEvolucionMensual(params);
  const corteEnero = useEvolucionMensual(
    { ...params, anio: anioActual - 1 }, abierto && mesActual === 1,
  );

  const paramsAvance = { ...params, anio: anioActual, estado_sot: "ATENDIDO" as const, dia_corte: diaActual };
  const avance = useEvolucionMensual(paramsAvance, vistaPersonal);
  const avanceDiciembre = useEvolucionMensual(
    { ...paramsAvance, anio: anioActual - 1 }, vistaPersonal && mesActual === 1,
  );

  function agruparAsesores(datos: typeof reporte.data, mesEnCurso: boolean) {
    const asesores = new Map<number, Asesor>();
    for (const fila of datos ?? []) {
      if (vistaPersonal && fila.asesor_id !== user?.id) continue;
      const nombreCanal = canales.get(Number(canal)) ?? fila.sede_modalidad;
      const asesor = asesores.get(fila.asesor_id) ?? {
        id: fila.asesor_id, nombre: fila.asesor_nombre, fechaIngreso: fila.fecha_inicio_contrato,
        canal: /CAMPO/i.test(nombreCanal) ? "CAMPO" : /CALL/i.test(nombreCanal) ? "CALL" : "—",
        ventas: Array<number>(12).fill(0), pagadas: Array<number>(12).fill(0),
        evaluables: Array<number>(12).fill(0), pagadosEvaluables: Array<number>(12).fill(0),
        corte: Array<number>(12).fill(0),
      };
      if (fila.num_mes) {
        const indice = fila.num_mes - 1;
        asesor.ventas[indice] += mesEnCurso && fila.num_mes === mesActual
          ? fila.total_al_corte ?? fila.total_ventas : fila.total_ventas;
        asesor.pagadas[indice] += mesEnCurso && fila.num_mes === mesActual
          ? fila.pagadas_al_corte ?? 0 : fila.total_pagadas;
        asesor.evaluables[indice] += fila.r1_evaluables ?? 0;
        asesor.pagadosEvaluables[indice] += fila.r1_pagados_evaluables ?? 0;
        asesor.corte[indice] += fila.total_al_corte ?? 0;
      }
      asesores.set(asesor.id, asesor);
    }
    return asesores;
  }
  const asesores = agruparAsesores(reporte.data, abierto);
  const total = (asesor: Asesor) => columnas.reduce((suma, mes) => suma + asesor.ventas[mes - 1], 0);
  const totalPagadas = (asesor: Asesor) => columnas.reduce((suma, mes) => suma + asesor.pagadas[mes - 1], 0);
  const filas = [...asesores.values()].filter((a) =>
    a.nombre.toLocaleLowerCase("es-PE").includes(busqueda.trim().toLocaleLowerCase("es-PE")),
  ).sort((a, b) => {
    const diferencia = orden === "total" ? total(b) - total(a)
      : orden === "nombre" ? 0 : b.ventas[ultimoMes - 1] - a.ventas[ultimoMes - 1];
    return diferencia || a.nombre.localeCompare(b.nombre, "es");
  });
  const visibles = comparar
    ? seleccion.flatMap((id) => asesores.get(id) ?? [])
    : [filas.find((a) => a.id === seleccion[0]) ?? filas[0]].filter(Boolean);
  const maximo = Math.max(1, ...filas.flatMap((a) => columnas.map((mes) => a.ventas[mes - 1])));
  const metasPorCanal: Record<string, number> = { CALL: 6, CAMPO: 9 };
  const meta = (asesor: Asesor) => estado === "ATENDIDO" ? metasPorCanal[asesor.canal] : undefined;
  const escala = Math.max(4, ...visibles.flatMap((a) => [
    meta(a) ?? 0, ...columnas.map((mes) => a.ventas[mes - 1]),
  ]));
  const puedeCompararCorte = abierto && !reporte.isPlaceholderData &&
    (mesActual !== 1 || (corteEnero.isSuccess && !corteEnero.isPlaceholderData));

  const diasMes = new Date(anioActual, mesActual, 0).getDate();
  const mesIso = `${anioActual}-${String(mesActual).padStart(2, "0")}`;
  const fechaCorte = `${mesIso}-${String(diaActual).padStart(2, "0")}`;

  function indicadores(asesor: Asesor, avanceActual = false) {
    const metaActual = avanceActual ? metasPorCanal[asesor.canal] : meta(asesor);
    const diciembre = avanceActual ? avanceDiciembre : corteEnero;
    const datosActuales = avanceActual
      ? avance.isSuccess && !avance.isPlaceholderData &&
        (mesActual !== 1 || (diciembre.isSuccess && !diciembre.isPlaceholderData))
      : abierto && puedeCompararCorte;
    if (!datosActuales || !metaActual) return null;
    if (asesor.fechaIngreso && asesor.fechaIngreso > fechaCorte) return null;
    const diaIngreso = asesor.fechaIngreso?.startsWith(`${mesIso}-`)
      ? Number(asesor.fechaIngreso.slice(8, 10))
      : 1;

    const anterior = mesActual === 1
      ? diciembre.data?.find((fila) => fila.asesor_id === asesor.id && fila.num_mes === 12)
      : {
        total_ventas: asesor.ventas[mesActual - 2],
        r1_evaluables: asesor.evaluables[mesActual - 2],
        r1_pagados_evaluables: asesor.pagadosEvaluables[mesActual - 2],
      };
    const mesAnterior = new Date(anioActual, mesActual - 1, 0);
    const mesAnteriorIso = `${mesAnterior.getFullYear()}-${String(mesAnterior.getMonth() + 1).padStart(2, "0")}`;
    const fechaFinAnterior = `${mesAnteriorIso}-${mesAnterior.getDate()}`;
    const sinVinculoAnterior = Boolean(asesor.fechaIngreso && asesor.fechaIngreso > fechaFinAnterior);
    const primerDiaAnterior = asesor.fechaIngreso?.startsWith(`${mesAnteriorIso}-`)
      ? Number(asesor.fechaIngreso.slice(8, 10)) : 1;
    const metaAnterior = calcularMetaAlCorte(metaActual, mesAnterior.getDate(), mesAnterior.getDate(), primerDiaAnterior);
    const metaAlCorte = calcularMetaAlCorte(metaActual, diasMes, diaActual, diaIngreso);
    const metaCierre = calcularMetaAlCorte(metaActual, diasMes, diasMes, diaIngreso);
    const resultado = evaluarPermanencia(
      asesor.ventas[mesActual - 1], metaAlCorte,
      diaActual === diasMes, anterior?.total_ventas ?? 0, metaAnterior,
      anterior?.r1_evaluables ?? 0, anterior?.r1_pagados_evaluables ?? 0,
    );
    if (sinVinculoAnterior) {
      return {
        ...resultado, diaIngreso, metaAlCorte, metaCierre, sinVinculoAnterior,
        motivoR1: "Tu fecha de ingreso es posterior a ese mes.",
        conclusion: resultado.produccion === "verde" ? "Producción al día" : "Revisar avance de producción",
      };
    }
    return { ...resultado, diaIngreso, metaAlCorte, metaCierre, sinVinculoAnterior };
  }

  function seleccionar(id: number) {
    setSeleccion((actual) => {
      if (!comparar) return [id];
      if (actual.includes(id)) return actual.filter((valor) => valor !== id);
      return actual.length < 3 ? [...actual, id] : actual;
    });
  }

  const asesorPersonal = vistaPersonal ? agruparAsesores(avance.data, true).get(user?.id ?? 0) : undefined;
  const avancePersonal = asesorPersonal ? indicadores(asesorPersonal, true) : null;
  const instalacionesAnterior = mesActual === 1
    ? avanceDiciembre.data?.find((fila) => fila.asesor_id === user?.id && fila.num_mes === 12)?.total_ventas ?? 0
    : asesorPersonal?.ventas[mesActual - 2] ?? 0;
  const pagadasAnterior = mesActual === 1
    ? avanceDiciembre.data?.find((fila) => fila.asesor_id === user?.id && fila.num_mes === 12)?.total_pagadas ?? 0
    : asesorPersonal?.pagadas[mesActual - 2] ?? 0;
  const produccionRoja = avancePersonal?.produccion === "rojo";
  const r1Rojo = avancePersonal?.r1 === "rojo" && !avancePersonal.sinVinculoAnterior;
  const tituloAviso = produccionRoja && r1Rojo ? "Tu permanencia está en riesgo"
    : produccionRoja ? "Prioriza tus instalaciones" : "Da seguimiento a tus primeros recibos impagos";
  const motivoAviso = produccionRoja && r1Rojo
    ? "Estás por debajo de la meta al corte y superas el límite de R1 impagos."
    : produccionRoja ? "Revisa cuántas instalaciones te faltan para alcanzar la meta al corte."
    : "Superas el límite de impagos. Revisa el listado de recibos evaluados.";


  return (
    <section className="space-y-4 rounded-xl border border-border bg-card p-4 text-foreground xl:p-6">
      <div className="flex items-center gap-2">
        <LineChartIcon size={16} className="text-primary" aria-hidden="true" />
        <h3 className="text-[14px] font-semibold text-foreground">
          {vistaPersonal ? "Mi evolución mensual" : "Evolución mensual por asesor"}
        </h3>
      </div>
      {vistaPersonal && <>
        {avancePersonal && asesorPersonal && <section className="space-y-3">
          <p className="text-sm text-muted-foreground">Corte al {diaActual} de {mesesLargos[mesActual - 1]}</p>
          {(produccionRoja || r1Rojo) && <div role="status" className={`flex gap-3 rounded-xl border p-4 ${produccionRoja && r1Rojo ? "border-red-500/60 bg-red-500/15" : "border-amber-500/45 bg-amber-500/10"}`}>
            <AlertCircle size={22} className="mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <p className="text-lg font-bold">{tituloAviso}</p>
              <p className="text-sm">{motivoAviso}</p>
              {r1Rojo && avancePersonal.r1Provisional && <p className="mt-1 text-xs">Resultado de R1 provisional.</p>}
            </div>
          </div>}
          <div className="grid gap-3 sm:grid-cols-2">
            <article className="space-y-2 rounded-xl border border-border p-4">
              <h5 className="font-semibold">Instalaciones de {mesesLargos[mesActual - 1]}</h5>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-3xl font-bold">{asesorPersonal.ventas[mesActual - 1]} de {avancePersonal.metaAlCorte}</p>
                <span className={`rounded-md px-2 py-1 text-xs font-semibold ${estilosIndicador[avancePersonal.produccion]}`}>
                  {avancePersonal.produccion === "verde" ? "En meta" : avancePersonal.produccion === "amarillo"
                    ? "A una instalación de la meta" : "Por debajo de la meta"}
                </span>
              </div>
              <p className="text-sm text-muted-foreground">Meta al corte</p>
              <p className="text-sm">Meta de cierre: {avancePersonal.metaCierre}
                {avancePersonal.diaIngreso > 1 && ` · Desde tu ingreso el día ${avancePersonal.diaIngreso}`}
              </p>
              <button type="button" className="text-sm font-semibold text-primary hover:underline"
                onClick={() => abrirDetalle("pendientes")}>Ver ventas pendientes de instalación</button>
            </article>
            <article className="space-y-2 rounded-xl border border-border p-4">
              <h5 className="font-semibold">R1 de {mesesLargos[(mesActual + 10) % 12]}</h5>
              {!avancePersonal.sinVinculoAnterior && <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xl font-semibold">{pagadasAnterior} de {instalacionesAnterior} pagados</p>
                  <span className={`rounded-md px-2 py-1 text-xs font-semibold ${estilosIndicador[avancePersonal.r1]}`}>
                    {avancePersonal.r1 === "verde" ? "Dentro del límite" : avancePersonal.r1 === "rojo"
                      ? "Requiere seguimiento" : "En evaluación"}
                  </span>
                </div>
                <p className="text-3xl font-bold">{instalacionesAnterior > 0
                  ? `${formatoPorcentaje.format(pagadasAnterior / instalacionesAnterior)} pagados` : "Sin instalaciones"}</p>
              </>}
              <p className={`rounded p-2 text-sm ${avancePersonal.sinVinculoAnterior ? "" : estilosIndicador[avancePersonal.r1]}`}>
                {avancePersonal.motivoR1}
              </p>
              {avancePersonal.r1Provisional && <p className="text-xs text-muted-foreground">Resultado provisional</p>}
              {avancePersonal.impagas > 0 && !avancePersonal.sinVinculoAnterior &&
                <button type="button" className="text-sm font-semibold text-primary hover:underline"
                  onClick={() => abrirDetalle("r1_impagos")}>Ver {avancePersonal.impagas} {avancePersonal.impagas === 1 ? "recibo impago" : "recibos impagos"}</button>}
            </article>
          </div>
          <details className="rounded-lg border border-border p-3 text-sm">
            <summary className="cursor-pointer font-semibold">¿Cómo se calcula?</summary>
            <p className="mt-2 text-muted-foreground">
              La cuota mensual se prorratea por los días calendario desde tu ingreso.
              Cada R1 se evalúa al cumplir 25 días de instalación. El límite de impagos
              es 15 % si alcanzaste la meta del mes y 0 % si quedaste por debajo.
            </p>
          </details>
        </section>}
        {avance.isPending && <p role="status" className="text-sm">Cargando tu avance actual…</p>}
        {avance.isError && <p role="alert" className="text-sm">No se pudo cargar tu avance actual.</p>}
        <h4 className="text-lg font-semibold">Mi historial</h4>
        <dialog ref={dialogo} onClose={() => setDetalle(null)} aria-labelledby="mi-evolucion-detalle"
          className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-md border-l border-border bg-card p-5 text-foreground backdrop:bg-black/50">
          <div className="mb-4 flex items-start justify-between gap-3">
            <h4 id="mi-evolucion-detalle" className="font-semibold">
              {detalle === "pendientes" ? "Ventas pendientes de instalación" : "Primeros recibos impagos"}
            </h4>
            <form method="dialog"><button className="rounded border border-border px-3 py-1 text-sm">Cerrar</button></form>
          </div>
          {listaDetalle.isPending && <p role="status">Cargando registros…</p>}
          {listaDetalle.isError && <p role="alert">No se pudo cargar el detalle.</p>}
          {listaDetalle.isSuccess && (listaDetalle.data.length ? (
            <ul className="divide-y divide-border">
              {listaDetalle.data.map((venta) => (
                <li key={venta.id} className="py-3 text-sm">
                  <p className="font-semibold">{venta.codigo_sot ? `SOT ${venta.codigo_sot}` : `Venta #${venta.id}`}</p>
                  <p className="text-muted-foreground">
                    {detalle === "pendientes" ? "Registro" : "Instalación"}: {venta.fecha.slice(0, 10)}
                    {detalle === "pendientes" && ` · ${venta.estado ?? "Pendiente"}`}
                  </p>
                </li>
              ))}
            </ul>
          ) : <p>Sin registros pendientes.</p>)}
        </dialog>
      </>}
      <div className="grid grid-cols-2 gap-3 rounded-xl border border-border p-3 md:grid-cols-4 xl:grid-cols-7">
        <Filtro label="Año">
          <select className={control} value={anio} onChange={(e) => setAnio(Number(e.target.value))}>
            {Array.from({ length: anioActual - 2019 }, (_, i) => anioActual - i).map((valor) =>
              <option key={valor} value={valor}>{valor}</option>)}
          </select>
        </Filtro>
        <Filtro label="Período">
          <select className={control} value={periodo} onChange={(e) => setPeriodo(Number(e.target.value))}>
            <option value={3}>Últimos 3 meses</option><option value={6}>Últimos 6 meses</option>
            <option value={12}>Todo el año</option>
          </select>
        </Filtro>
        {mostrarOrigen && <>
          <Filtro label="Sede">
            <select className={control} value={sede} onChange={(e) => {
              setSede(e.target.value); setCanal(""); setGrupo("");
            }}>
              <option value="">Todas</option>
              {[...sedes].map(([id, nombre]) => <option key={id} value={id}>{nombre}</option>)}
            </select>
          </Filtro>
          <Filtro label="Canal">
            <select className={control} value={canal} onChange={(e) => {
              setCanal(e.target.value); setGrupo("");
            }}>
              <option value="">Todos</option>
              {[...canales].map(([id, nombre]) => <option key={id} value={id}>{nombre}</option>)}
            </select>
          </Filtro>
          <Filtro label="Grupo">
            <select className={control} value={grupo} onChange={(e) => setGrupo(e.target.value)}>
              <option value="">Todos</option>
              {gruposCanal.map((item) => <option key={item.id} value={item.id}>
                {[!sede && item.nombre_sucursal, !canal && item.nombre_modalidad, `Grupo ${item.grupo}`].filter(Boolean).join(" · ")}
              </option>)}
            </select>
          </Filtro>
        </>}
        <Filtro label="Estado de venta">
          <select className={control} value={estado} onChange={(e) => setEstado(e.target.value as EstadoSOT)}>
            {ESTADO_SOT_OPTIONS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
        </Filtro>
        {!vistaPersonal && <Filtro label="Asesores">
          <select className={control} value={activos} onChange={(e) => setActivos(e.target.value as EstadoAsesor)}>
            <option value="activos">Activos</option><option value="inactivos">Inactivos</option><option value="todos">Todos</option>
          </select>
        </Filtro>}
      </div>
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border p-3">
        {!vistaPersonal && <>
        <div className="relative w-full sm:w-60">
          <Search size={16} className="pointer-events-none absolute left-3 top-3 text-muted-foreground" />
          <input aria-label="Buscar asesor" className={`${control} w-full pl-9`} placeholder="Buscar asesor"
            value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
        </div>
        <select aria-label="Ordenar producción" className={control} value={orden} onChange={(e) => setOrden(e.target.value)}>
          <option value="ultimo">{meses[ultimoMes - 1]} ↓</option><option value="total">Total ↓</option>
          <option value="nombre">Nombre A–Z</option>
        </select>
        <button type="button" aria-pressed={comparar} disabled={!filas.length}
          className="h-10 rounded-lg bg-cyan-400 px-4 text-sm font-semibold text-slate-950 disabled:opacity-50"
          onClick={() => { setSeleccion(visibles.slice(0, 1).map((a) => a.id)); setComparar(!comparar); }}>
          {comparar ? "Terminar comparación" : "Comparar asesores"}
        </button>
        {comparar && <span className="text-sm text-muted-foreground">Selecciona hasta 3 ({visibles.length}/3)</span>}
        </>}
        {abierto && <span className="text-sm capitalize">{mesesLargos[mesActual - 1]} al día {diaActual}</span>}
      </div>
      {opciones.isError && <p role="alert">No se pudieron cargar las sedes y grupos.</p>}
      {reporte.isError ? <p role="alert">No se pudo cargar la producción mensual.</p>
        : reporte.isPending ? <p role="status">Cargando producción mensual…</p>
        : !filas.length ? <p className="py-8 text-center text-muted-foreground">{vistaPersonal ? "Sin datos para estos filtros." : "Sin asesores para estos filtros."}</p>
        : <div className={vistaPersonal ? "grid gap-4" : "grid gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]"} aria-busy={reporte.isFetching}>
          {!vistaPersonal && <div className="min-w-0 rounded-xl border border-border p-3">
            <h3 className="mb-3 text-lg font-semibold">Producción del equipo</h3>
            <div className="max-h-[32rem] overflow-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 z-10 bg-card">
                  <tr className="border-b border-border">
                    <th scope="col" className="px-3 py-2 text-left">Asesor</th>
                    <th scope="col" className="px-2 py-2 text-left">Canal</th>
                    {columnas.map((mes) => <th key={mes} scope="col" className="px-2 py-2">
                      {meses[mes - 1]}{abierto && mes === mesActual ? "*" : ""}
                    </th>)}
                    <th scope="col" className="px-3 py-2">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {filas.map((asesor) => {
                    const indicador = indicadores(asesor);
                    const metaAsesor = meta(asesor);
                    const elegido = visibles.some((a) => a.id === asesor.id);
                    return <tr key={asesor.id} className={`border-b border-border ${elegido ? "bg-cyan-500/15" : ""}`}>
                      <th scope="row" className="px-3 py-2.5 text-left font-semibold">
                        <button type="button" aria-pressed={elegido}
                          disabled={comparar && visibles.length >= 3 && !elegido}
                          onClick={() => seleccionar(asesor.id)}
                          className="text-left hover:text-cyan-500 disabled:opacity-60">{asesor.nombre}</button>
                      </th>
                      <td className="px-2 py-2 text-xs">{asesor.canal}</td>
                      {columnas.map((mes) => {
                        const valor = asesor.ventas[mes - 1];
                        const dias = new Date(anio, mes, 0).getDate();
                        const prefijo = `${anio}-${String(mes).padStart(2, "0")}`;
                        const inicio = asesor.fechaIngreso?.startsWith(`${prefijo}-`)
                          ? Number(asesor.fechaIngreso.slice(8, 10)) : 1;
                        const vinculo = !asesor.fechaIngreso || asesor.fechaIngreso <= `${prefijo}-${dias}`;
                        const color = abierto && mes === mesActual
                          ? indicador?.produccion
                          : metaAsesor && vinculo && !reporte.isPlaceholderData
                            ? evaluarR1(
                              valor, calcularMetaAlCorte(metaAsesor, dias, dias, inicio), asesor.evaluables[mes - 1], asesor.pagadosEvaluables[mes - 1],
                            ).r1
                            : undefined;
                        return <td key={mes} className={`px-2 py-2 text-center tabular-nums ${color ? estilosIndicador[color] : ""}`}
                          style={color ? undefined : { backgroundColor: `rgba(6, 182, 212, ${0.38 * valor / maximo})` }}>
                            {valor}
                            {mostrarR1 && <span className="block whitespace-nowrap text-xs text-muted-foreground">
                              {resumenR1(asesor.pagadas[mes - 1], valor)}
                            </span>}
                          </td>;
                      })}
                      <td className="px-3 py-2 text-center font-bold tabular-nums">{total(asesor)}
                        {mostrarR1 && <span className="block whitespace-nowrap text-xs font-normal text-muted-foreground">
                          {resumenR1(totalPagadas(asesor), total(asesor))}
                        </span>}
                      </td>
                    </tr>;
                  })}
                </tbody>
              </table>
            </div>
          </div>}
          <div className="grid min-w-0 gap-3">
            {visibles.map((asesor) => {
              const indicador = indicadores(asesor);
              const corteAnterior = mesActual === 1
                ? corteEnero.data?.find((fila) => fila.asesor_id === asesor.id && fila.num_mes === 12)?.total_al_corte ?? 0
                : asesor.corte[mesActual - 2];
              const variacion = asesor.ventas[ultimoMes - 1] - corteAnterior;
              const metaAsesor = meta(asesor);
              const barras = columnas.map((mes) => ({
                mes: `${meses[mes - 1]}${vistaPersonal && abierto && mes === mesActual ? "*" : ""}`,
                cantidad: asesor.ventas[mes - 1],
                pagadas: asesor.pagadas[mes - 1],
                abierto: abierto && mes === mesActual,
              }));
              return <article key={asesor.id} className="min-w-0 rounded-xl border border-border p-4">
                {!vistaPersonal && <h3 className="text-lg font-bold">{asesor.nombre}</h3>}
                {!vistaPersonal && <p className="text-sm text-muted-foreground">
                  Producción mensual · {ESTADO_SOT_OPTIONS.find((opcion) => opcion.value === estado)?.label}
                </p>}
                {!vistaPersonal && <dl className="my-3 grid grid-cols-3 gap-2">
                  <div className="rounded-lg border border-border p-2">
                    <dt className="text-xs">Total del período</dt><dd className="text-xl font-bold">{total(asesor)}</dd>
                    {mostrarR1 && <dd className="text-xs text-muted-foreground">
                      {resumenR1(totalPagadas(asesor), total(asesor))}
                    </dd>}
                  </div>
                  <div className="rounded-lg border border-border p-2">
                    <dt className="text-xs capitalize">{mesesLargos[ultimoMes - 1]}</dt>
                    <dd className="text-xl font-bold">{asesor.ventas[ultimoMes - 1]}</dd>
                    {mostrarR1 && <dd className="text-xs text-muted-foreground">
                      {resumenR1(asesor.pagadas[ultimoMes - 1], asesor.ventas[ultimoMes - 1])}
                    </dd>}
                  </div>
                  {abierto && <div className="rounded-lg border border-border p-2">
                    <dt className="text-xs">{vistaPersonal ? "Frente a" : "Vs."} {mesesLargos[(mesActual + 10) % 12]} al día {diaActual}</dt>
                    <dd className="text-xl font-bold text-cyan-500">
                      {puedeCompararCorte && !indicador?.sinVinculoAnterior
                        ? vistaPersonal
                          ? variacion === 0 ? "Mismo avance" : `${Math.abs(variacion)} ${Math.abs(variacion) === 1 ? "venta" : "ventas"} ${variacion > 0 ? "más" : "menos"}`
                          : `${variacion > 0 ? "+" : ""}${variacion}`
                        : "—"}
                    </dd>
                  </div>}
                </dl>}
                {!vistaPersonal && indicador && <div className="mb-4 rounded-lg border border-border p-3 text-sm">
                  <h4 className="font-semibold">{indicador.conclusion}
                    {indicador.r1Provisional && <span className="ml-2 text-xs font-normal text-muted-foreground">
                      R1 provisional
                    </span>}
                  </h4>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    <div className={`rounded p-2 ${estilosIndicador[indicador.produccion]}`}>
                      <p className="font-medium">Producción de {mesesLargos[mesActual - 1]}</p>
                      <p>{indicador.motivoProduccion}</p>
                      {indicador.diaIngreso > 1 && <p className="text-xs">
                        Meta calculada desde su ingreso el día {indicador.diaIngreso}
                      </p>}
                    </div>
                    <div className={`rounded p-2 ${estilosIndicador[indicador.r1]}`}>
                      <p className="font-medium">R1 de {mesesLargos[(mesActual + 10) % 12]}</p>
                      <p>{indicador.motivoR1}</p>
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    R1 evaluable al cumplir 25 días desde la instalación. Límite de impagos: 15 % si alcanzó la meta anterior y 0 % si quedó por debajo.
                  </p>
                </div>}
                <ResponsiveContainer width="100%" height={210}>
                  <BarChart data={barras} margin={{ top: 20, right: 14, left: 0, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke="var(--border)" />
                    <XAxis dataKey="mes" tick={{ fontSize: 12 }} interval={0} />
                    <YAxis width={32} allowDecimals={false} domain={[0, escala + 2]} tick={{ fontSize: 12 }} />
                    <Tooltip cursor={false} contentStyle={{ background: "var(--card)", border: "1px solid var(--border)" }} />
                    {!vistaPersonal && metaAsesor && <ReferenceLine y={metaAsesor} stroke="var(--muted-foreground)"
                      strokeDasharray="4 3" label={{ value: `Meta: ${metaAsesor}`, position: "insideTopRight", fontSize: 11 }} />}
                    {vistaPersonal && mostrarR1 && <Legend />}
                    <Bar name={vistaPersonal && mostrarR1 ? "Instalaciones" : "Ventas"} dataKey="cantidad" fill={acento} maxBarSize={66} isAnimationActive={false}>
                      <LabelList dataKey="cantidad" position="top" className="fill-foreground" fontSize={12} />
                      {barras.map((barra) => <Cell key={barra.mes} stroke={acento} strokeWidth={barra.abierto ? 2 : 0}
                        fillOpacity={barra.abierto && !vistaPersonal ? 0.22 : 1} />)}
                    </Bar>
                    {vistaPersonal && mostrarR1 && <Bar name="R1 pagados" dataKey="pagadas" fill="#14b8a6" maxBarSize={66} isAnimationActive={false}>
                      <LabelList dataKey="pagadas" position="top" className="fill-foreground" fontSize={12} />
                    </Bar>}
                  </BarChart>
                </ResponsiveContainer>
              </article>;
            })}
            {comparar && visibles.length === 0 && <p className="p-4 text-muted-foreground">Selecciona un asesor en la tabla.</p>}
          </div>
        </div>}
      {mostrarR1 && <p className="text-xs text-muted-foreground">
        R1 = primer recibo pagado. El porcentaje se calcula sobre las instalaciones del mismo mes.
        Los pagos se muestran según el último registro del CRM.
      </p>}
      {abierto && <p className="text-xs text-muted-foreground">* Mes en curso. Corte al día {diaActual}.</p>}
    </section>
  );
};
