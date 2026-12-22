import { MatrizPivote } from "../components/MatrizPivote";
import { BarrasRendimientoMes } from "../components/BarrasRendimientoMes";
import { EvolucionMensualAsesores } from "../components/EvolucionMensualAsesores";
import { TendenciaDiariaComparativa } from "../components/TendenciaDiariaComparativa";
import { ArbolJerarquico } from "../components/ArbolJerarquico";
import { RetencionPagos } from "../components/RetencionPagos";
import { RetencionPagosPorAsesor } from "../components/RetencionPagosPorAsesor";

export const AnalyticsDashboardPage = () => {
  return (
    <div className="flex flex-col gap-5 animate-in fade-in duration-500">
      <div>
        <h1 className="text-[20px] font-bold text-foreground">
          Panel Analítico
        </h1>
        <p className="text-[13px] text-muted-foreground">
          Rendimiento comercial, tendencias y distribución por segmento.
        </p>
      </div>

      <BarrasRendimientoMes />
      <EvolucionMensualAsesores />

      <TendenciaDiariaComparativa />

      <RetencionPagos />

      <RetencionPagosPorAsesor></RetencionPagosPorAsesor>

      <MatrizPivote />
      <ArbolJerarquico />
    </div>
  );
};
