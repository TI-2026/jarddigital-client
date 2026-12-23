import { useMisMetricas } from "../hooks/useDashboard";

export const ResumenAsesorMensual = () => {
  const { data } = useMisMetricas();
  if (!data?.top_productos.length) return null;

  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-sm hover:shadow-md hover:border-sky-400/30 transition-all duration-200">
      <h3 className="text-[14px] font-semibold text-foreground mb-3">
        Tus productos más vendidos
      </h3>
      <div className="flex flex-col gap-2">
        {data.top_productos.map((p, i) => (
          <div
            key={p.nombre}
            className="flex items-center justify-between text-[13px] rounded-lg px-2 py-1.5 -mx-2 hover:bg-sky-500/5 transition-colors"
          >
            <span className="text-muted-foreground">
              <span className="font-mono text-[11px] text-sky-500/70 mr-2">
                #{i + 1}
              </span>
              {p.nombre}
            </span>
            <span className="font-semibold text-foreground">{p.total}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
