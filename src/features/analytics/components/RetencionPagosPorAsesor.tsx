import { RetencionDetalleDialog, type SeleccionRetencion } from "./RetencionDetalleDialog";
import { Bar, CartesianGrid, Cell, ComposedChart, LabelList, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Link } from "react-router-dom";
import { useMemo, useState, useEffect } from "react";
import { Loader2, Users, Filter, Calendar, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { api } from "@/api/axios";
import { useRetencionPagosPorAsesor } from "../hooks/useAnalytics";
import { useAuth } from "@/features/auth/context/useAuth";
import type { RetencionAsesorFila } from "../types/analytics.types";

const MESES = [
  { v: 1, n: "Enero" },
  { v: 2, n: "Febrero" },
  { v: 3, n: "Marzo" },
  { v: 4, n: "Abril" },
  { v: 5, n: "Mayo" },
  { v: 6, n: "Junio" },
  { v: 7, n: "Julio" },
  { v: 8, n: "Agosto" },
  { v: 9, n: "Septiembre" },
  { v: 10, n: "Octubre" },
  { v: 11, n: "Noviembre" },
  { v: 12, n: "Diciembre" },
];

const restarMeses = (fecha: Date, offset: number) => {
  const anio = fecha.getFullYear();
  const mes = fecha.getMonth() + 1;
  const totalMeses = anio * 12 + (mes - 1) - offset;
  return { anio: Math.floor(totalMeses / 12), mes: (totalMeses % 12) + 1 };
};

const colorGrafico = (porcentaje: number) =>
  porcentaje < 65 ? "#ef4444" : porcentaje < 85 ? "#f59e0b" : "#10b981";

const colorPorcentaje = (pct: number, sinDatos: boolean) => {
  if (sinDatos) return "text-muted-foreground/40";
  if (pct < 65) return "text-red-600 dark:text-red-400";
  if (pct < 85) return "text-amber-600 dark:text-amber-400";
  return "text-emerald-600 dark:text-emerald-400";
};

export const RetencionPagosPorAsesor = () => {
  const { user } = useAuth();
  const puedeEditarSeguimiento = user?.rol?.codigo === "DUENO" || user?.rol?.codigo === "SEGUIMIENTO";
  const puedeConsultarDetalle = ["DUENO", "SEGUIMIENTO", "COORDINADOR", "SUPERVISOR", "ASESOR"].includes(user?.rol?.codigo ?? "");
  const [detalle, setDetalle] = useState<SeleccionRetencion | null>(null);
  const abrirTotal = (recibo: number) => setDetalle({
    recibo, etiqueta: "Total general",
    origen: idModalidadSede === "TODAS" ? undefined : idModalidadSede,
  });
  const vistaPropia = user?.rol?.codigo === "ASESOR";
  const puedeVerFiltrosSede = user?.rol?.codigo !== "SUPERVISOR" && !vistaPropia;

  const hoy = new Date();
  const periodoPorDefecto = restarMeses(hoy, 2);

  const [anio, setAnio] = useState<number>(periodoPorDefecto.anio);
  const [mes, setMes] = useState<number>(periodoPorDefecto.mes);
  const [idModalidadSede, setIdModalidadSede] = useState<number | "TODAS">(
    "TODAS",
  );
  const [sedesOpciones, setSedesOpciones] = useState<
    { id: number; etiqueta: string; id_sucursal: number; id_modalidad: number }[]
  >([]);

  useEffect(() => {
    if (!puedeVerFiltrosSede) return;
    const fetchSedes = async () => {
      try {
        const { data } = await api.get("/core/sucursales-modalidades/");
        const opciones: typeof sedesOpciones = data.results || data;
        setSedesOpciones(user?.rol?.codigo === "SEGUIMIENTO"
          ? opciones.filter((opcion) => user.sucursales?.some((sede) => sede.id_modalidad_sede === opcion.id))
          : opciones);
      } catch (error) {
        console.error("Error al cargar sedes:", error);
      }
    };
    fetchSedes();
  }, [puedeVerFiltrosSede, user]);

  const { data, isLoading, isFetching, isPlaceholderData, isError } = useRetencionPagosPorAsesor({
    anio,
    mes,
    id_modalidad_sede:
      idModalidadSede === "TODAS" ? undefined : idModalidadSede,
    filtro_activo: "todos",
  }, user?.id);

  // Agrupamos por sede_modalidad para renderizar bloques, igual que MatrizPivote
  const gruposPorSede = useMemo(() => {
    if (!data) return [];
    const mapa = new Map<number | string, RetencionAsesorFila[]>();
    for (const fila of data) {
      if (fila.total_instaladas <= 0 || (vistaPropia && fila.asesor_id !== user?.id)) continue;
      const clave = fila.origen_id ?? fila.sede_modalidad;
      const grupo = mapa.get(clave) ?? [];
      grupo.push(fila);
      mapa.set(clave, grupo);
    }
    return Array.from(mapa.entries());
  }, [data, vistaPropia, user?.id]);

  const resumen = useMemo(() => resumirRetencion(gruposPorSede.flatMap(([, filas]) => filas)), [gruposPorSede]);
  const curva = resumen.pagos.map((pagaron, indice) => {
    const porcentaje = porcentajeRetencion(pagaron, resumen.total);
    return {
      recibo: `R${indice + 1}`,
      pagaron,
      porcentaje,
      etiqueta: `${pagaron}/${resumen.total}`,
    };
  });
  const enlaceSeguimiento = (origen?: number, asesor?: number, seguimientoId?: number) => {
    const params = new URLSearchParams({ anio: String(anio), mes: String(mes) });
    if (origen !== undefined) {
      params.set("grupo", String(origen));
      const opcion = sedesOpciones.find((sede) => sede.id === origen);
      if (opcion) {
        params.set("sede", String(opcion.id_sucursal));
        params.set("modalidad", String(opcion.id_modalidad));
      }
    }
    if (asesor !== undefined) params.set("asesor", String(asesor));
    if (seguimientoId !== undefined) params.set("seguimiento", String(seguimientoId));
    return `/tracking?${params}`;
  };

  const nombreMesActual = MESES.find((m) => m.v === mes)?.n;

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="flex items-center justify-between gap-3 p-4 border-b border-border flex-wrap">
        <div className="flex items-center gap-2">
          <Users size={16} className="text-primary" />
          <h3 className="text-[14px] font-semibold text-foreground">
            {vistaPropia ? "Mi Retención de Pagos" : "Retención de Pagos"} — {nombreMesActual} {anio}
          </h3>
          {isFetching && !isLoading && (
            <Loader2 size={13} className="animate-spin text-muted-foreground" />
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {puedeEditarSeguimiento && (
            <Link
              to={enlaceSeguimiento(idModalidadSede === "TODAS" ? undefined : idModalidadSede)}
              className="inline-flex h-9 items-center rounded-lg border border-primary/40 px-3 text-sm font-medium text-primary hover:bg-primary/10"
            >
              Editar seguimiento
            </Link>
          )}
          {puedeVerFiltrosSede && sedesOpciones.length > 0 && (
            <div className="flex items-center gap-1.5 bg-background border border-input rounded-lg px-2 h-9 max-w-[200px]">
              <Filter size={12} className="text-muted-foreground shrink-0" />
              <select
                value={idModalidadSede}
                onChange={(e) =>
                  setIdModalidadSede(
                    e.target.value === "TODAS"
                      ? "TODAS"
                      : Number(e.target.value),
                  )
                }
                className="text-[13px] bg-transparent border-none outline-none focus:ring-0 text-foreground cursor-pointer truncate w-full"
              >
                <option value="TODAS">Todas las Sedes</option>
                {sedesOpciones.map((sede) => (
                  <option key={sede.id} value={sede.id}>
                    {sede.etiqueta}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center gap-1.5 bg-background border border-input rounded-lg px-2 h-9">
            <Calendar size={12} className="text-muted-foreground" />
            <select
              value={mes}
              onChange={(e) => setMes(Number(e.target.value))}
              className="text-[13px] bg-transparent border-none outline-none focus:ring-0 text-foreground cursor-pointer"
            >
              {MESES.map((m) => (
                <option key={m.v} value={m.v}>
                  {m.n}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-background border border-input rounded-lg px-2 h-9">
            <select
              value={anio}
              onChange={(e) => setAnio(Number(e.target.value))}
              className="text-[13px] font-semibold bg-transparent border-none outline-none focus:ring-0 text-primary cursor-pointer"
            >
              {[
                hoy.getFullYear() - 1,
                hoy.getFullYear(),
                hoy.getFullYear() + 1,
              ].map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>


        </div>
      </div>

      {isError ? (
        <p role="alert" className="p-4 text-sm text-destructive">No se pudo cargar la retención de pagos.</p>
      ) : isLoading || isPlaceholderData ? (
          <div className="flex items-center justify-center h-48">
            <Loader2 size={20} className="animate-spin text-muted-foreground" />
          </div>
        ) : !data || gruposPorSede.length === 0 ? (
          <div className="flex items-center justify-center h-48 text-[13px] text-muted-foreground">
            Sin ventas instaladas en {nombreMesActual} {anio} para calcular
            retención.
          </div>
        ) : (
          <>
          <section className="border-b border-border p-4">
            <h4 className="mb-3 text-sm font-semibold">Curva de retención de pagos</h4>
            <div className="overflow-x-auto">
            <div className="min-w-[680px]">
            <ResponsiveContainer width="100%" height={260}>
              <ComposedChart data={curva} margin={{ top: 44, right: 24, left: 0, bottom: 4 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="recibo" tick={{ fontSize: 12 }} />
                <YAxis yAxisId="pagos" width={40} allowDecimals={false} domain={[0, resumen.total]} />
                <YAxis yAxisId="porcentaje" orientation="right" width={48} domain={[0, 100]}
                  tickFormatter={(valor) => `${valor}%`} />
                <Tooltip formatter={(valor, nombre) => nombre === "Retención" ? `${valor}%` : valor} />
                <Bar yAxisId="pagos" name="Recibos pagados" dataKey="pagaron" radius={[4, 4, 0, 0]}
                  maxBarSize={50} isAnimationActive={false}>
                  {curva.map(({ recibo, porcentaje }) => (
                    <Cell key={recibo} fill={colorGrafico(porcentaje)} />
                  ))}
                </Bar>
                <Line yAxisId="porcentaje" name="Retención" dataKey="porcentaje" stroke="#3b82f6" strokeWidth={3}
                  dot={({ cx, cy, payload }) => {
                    if (cx == null || cy == null || !payload) return <g />;
                    const { recibo, porcentaje } = payload as (typeof curva)[number];
                    return <circle key={recibo} cx={cx} cy={cy} r={5} fill={colorGrafico(porcentaje)} stroke="var(--card)" strokeWidth={2} />;
                  }}
                  isAnimationActive={false}>
                  <LabelList dataKey="etiqueta" content={({ viewBox, index }) => {
                    const punto = typeof index === "number" ? curva[index] : undefined;
                    if (!punto || !viewBox || !("x" in viewBox) || !("y" in viewBox)) return null;
                    const x = Number(viewBox.x) + Number(viewBox.width ?? 0) / 2;
                    const y = Number(viewBox.y);
                    return (
                      <text x={x} y={y - 27} textAnchor="middle">
                        <tspan x={x} fill={colorGrafico(punto.porcentaje)} fontSize={14} fontWeight={700}>
                          {punto.porcentaje}%
                        </tspan>
                        <tspan x={x} dy={15} fontSize={12}
                          className={cn("fill-foreground", puedeConsultarDetalle && "cursor-pointer underline")}
                          role={puedeConsultarDetalle ? "button" : undefined}
                          tabIndex={puedeConsultarDetalle ? 0 : undefined}
                          aria-label={puedeConsultarDetalle ? `Ver ${punto.recibo}: ${punto.etiqueta} ventas pagadas` : undefined}
                          onClick={puedeConsultarDetalle ? () => abrirTotal(Number(punto.recibo.slice(1))) : undefined}
                          onKeyDown={puedeConsultarDetalle ? (event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              abrirTotal(Number(punto.recibo.slice(1)));
                            }
                          } : undefined}>
                          {punto.etiqueta}
                        </tspan>
                      </text>
                    );
                  }} />
                </Line>
              </ComposedChart>
            </ResponsiveContainer>
            </div>
            </div>
          </section>
          <div className="overflow-x-auto">
          <table aria-label="Retención de pagos por grupo y asesor" className="w-full text-[12px] border-collapse min-w-[900px]">
            <thead>
              <tr className="bg-muted/50">
                <th className="sticky left-0 bg-muted/50 text-left px-3 py-2 font-semibold text-muted-foreground whitespace-nowrap z-10">
                  Asesor
                </th>
                <th className="px-2 py-2 font-semibold text-muted-foreground text-center w-[60px]">
                  Total
                </th>
                {Array.from({ length: 6 }, (_, i) => i + 1).map((m) => (
                  <th
                    key={m}
                    className="px-2 py-2 font-semibold text-muted-foreground text-center w-[90px]"
                  >
                    R{m}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="border-y border-border bg-primary/10 text-sm font-bold">
                <th scope="row" className="sticky left-0 bg-card px-3 py-2.5 text-left">
                  <div className="flex items-center justify-between gap-3">
                    Total general
                    {puedeEditarSeguimiento && (
                      <Link to={enlaceSeguimiento(idModalidadSede === "TODAS" ? undefined : idModalidadSede)}
                        className="text-xs text-primary hover:underline" aria-label="Editar seguimiento del total general">
                        Editar
                      </Link>
                    )}
                  </div>
                </th>
                <CeldasRetencion total={resumen.total} pagos={resumen.pagos} destacado
                  abrirDetalle={puedeConsultarDetalle ? abrirTotal : undefined} />
              </tr>
              {gruposPorSede.map(([clave, filas]) => (
                <FragmentoGrupoSede
                  key={clave}
                  sede={filas[0].sede_modalidad}
                  filas={filas}
                  abrirDetalle={puedeConsultarDetalle ? (recibo, asesor) => setDetalle({
                    recibo,
                    etiqueta: asesor ? asesor.asesor_nombre : filas[0].sede_modalidad,
                    origen: typeof clave === "number" ? clave : null,
                    asesor: asesor?.asesor_id,
                  }) : undefined}
                  crearEnlace={puedeEditarSeguimiento && typeof clave === "number"
                    ? (asesor) => enlaceSeguimiento(clave, asesor) : undefined}
                />
              ))}
            </tbody>
          </table>
          </div>
          </>
        )}
      {detalle && (
        <RetencionDetalleDialog seleccion={detalle} anio={anio} mes={mes}
          periodo={`${nombreMesActual} ${anio}`} usuarioId={user?.id}
          enlaceEdicion={puedeEditarSeguimiento
            ? (id) => enlaceSeguimiento(detalle.origen ?? undefined, detalle.asesor, id)
            : undefined}
          onClose={() => setDetalle(null)} />
      )}
    </div>
  );
};

function resumirRetencion(filas: RetencionAsesorFila[]) {
  const total = filas.reduce((suma, fila) => suma + fila.total_instaladas, 0);
  const pagos = Array.from({ length: 6 }, (_, indice) => filas.reduce(
    (suma, fila) => suma + (fila.retencion.find((r) => r.mes_cobro === indice + 1)?.pagaron ?? 0), 0,
  ));
  return { total, pagos };
}

function porcentajeRetencion(pagaron: number, total: number) {
  return total > 0 ? Math.round(pagaron / total * 1000) / 10 : 0;
}

function CeldasRetencion({ total, pagos, destacado = false, abrirDetalle }: {
  total: number; pagos: number[]; destacado?: boolean; abrirDetalle?: (recibo: number) => void;
}) {
  return <>
    <td className={cn("px-2 py-1.5 text-center text-primary bg-primary/5", destacado ? "font-bold" : "font-semibold")}>{total}</td>
    {pagos.map((pagaron, indice) => {
      const porcentaje = porcentajeRetencion(pagaron, total);
      return <td key={indice} className="whitespace-nowrap px-2 py-1.5 text-center">
        <span className={cn(destacado ? "font-bold" : "font-medium", colorPorcentaje(porcentaje, false))}>
          {abrirDetalle ? (
            <button type="button" className="cursor-pointer underline decoration-dotted underline-offset-2 hover:decoration-solid"
              aria-label={`Ver R${indice + 1}: ${pagaron} de ${total} ventas pagadas`}
              onClick={() => abrirDetalle(indice + 1)}>
              {pagaron}/{total}
            </button>
          ) : `${pagaron}/${total}`}
          <span className={cn("ml-1", !destacado && "text-[10px] opacity-70")}>({porcentaje}%)</span>
        </span>
      </td>;
    })}
  </>;
}

const FragmentoGrupoSede = ({ sede, filas, crearEnlace, abrirDetalle }: {
  sede: string; filas: RetencionAsesorFila[];
  crearEnlace?: (asesor?: number) => string;
  abrirDetalle?: (recibo: number, asesor?: RetencionAsesorFila) => void;
}) => {
  const [expandido, setExpandido] = useState(false);
  const { total, pagos } = resumirRetencion(filas);
  return <>
    <tr className="border-y border-border bg-muted/30">
      <th scope="row" className="sticky left-0 bg-card px-3 py-2 text-left">
        <div className="flex items-center gap-3">
          <button type="button" aria-expanded={expandido} onClick={() => setExpandido(!expandido)}
            className="flex w-full items-center gap-2 text-left font-semibold text-foreground">
            <ChevronRight size={14} aria-hidden="true" className={cn("shrink-0 transition-transform", expandido && "rotate-90")} />
            {sede}
          </button>
          {crearEnlace && (
            <Link to={crearEnlace()} className="shrink-0 text-primary hover:underline" aria-label={`Editar seguimiento de ${sede}`}>
              Editar
            </Link>
          )}
        </div>
      </th>
      <CeldasRetencion total={total} pagos={pagos} abrirDetalle={abrirDetalle} />
    </tr>
    {expandido && filas.map((fila) => (
      <tr key={fila.asesor_id} className="hover:bg-muted/20">
        <th scope="row" className="sticky left-0 whitespace-nowrap bg-card py-1.5 pl-8 pr-3 text-left font-normal text-foreground">
          <div className="flex items-center justify-between gap-3">
            {fila.asesor_nombre}
            {crearEnlace && (
              <Link to={crearEnlace(fila.asesor_id)} className="text-primary hover:underline"
                aria-label={`Editar seguimiento de ${fila.asesor_nombre}`}>
                Editar
              </Link>
            )}
          </div>
        </th>
        <CeldasRetencion total={fila.total_instaladas}
          abrirDetalle={abrirDetalle ? (recibo) => abrirDetalle(recibo, fila) : undefined} pagos={Array.from({ length: 6 }, (_, indice) =>
          fila.retencion.find((r) => r.mes_cobro === indice + 1)?.pagaron ?? 0)} />
      </tr>
    ))}
  </>;
};
