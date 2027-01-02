import { api } from "@/api/axios"; // Usamos la instancia oficial del proyecto
import type {
  Producto,
  ProductoFiltros,
  CreateProductoPayload,
  UpdateProductoPayload,
  ProductosResponse,
} from "../types/productos.types";

// Limpia undefined/null del objeto de filtros antes de enviarlo
function cleanParams(obj: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(obj).filter(
      ([, v]) => v !== undefined && v !== "" && v !== null,
    ),
  );
}

export const productosService = {
  /** Listado paginado con filtros */
  getAll: async (filtros: ProductoFiltros = {}): Promise<ProductosResponse> => {
    const { page = 1, ...rest } = filtros;
    const { data } = await api.get("/sales/productos/", {
      params: cleanParams({ ...rest, page, page_size: 50 }),
    });
    return data;
  },

  /** Todos los productos que coinciden con los filtros, para exportación. */
  getAllForExport: async (filtros: ProductoFiltros = {}): Promise<Producto[]> => {
    const items: Producto[] = [];
    let page = 1;

    while (true) {
      const { data } = await api.get<ProductosResponse>("/sales/productos/", {
        params: cleanParams({
          ...filtros,
          page,
          page_size: 500,
        }),
      });

      if (Array.isArray(data)) return data;

      items.push(...data.results);
      if (!data.next) return items;
      page += 1;
    }
  },

  /** Detalle de un producto */
  getById: async (id: number): Promise<Producto> => {
    const { data } = await api.get(`/sales/productos/${id}/`);
    return data;
  },

  /** Crear producto */
  create: async (payload: CreateProductoPayload): Promise<Producto> => {
    const { data } = await api.post("/sales/productos/", payload);
    return data;
  },

  /** Edición parcial */
  update: async (
    id: number,
    payload: UpdateProductoPayload,
  ): Promise<Producto> => {
    const { data } = await api.patch(`/sales/productos/${id}/`, payload);
    return data;
  },

  habilitarEdicion: async (id: number): Promise<Producto> => {
    const { data } = await api.post<Producto>(`/sales/productos/${id}/habilitar-edicion/`);
    return data;
  },

  /** Borrado lógico (activo=false) */
  softDelete: async (id: number): Promise<void> => {
    const { data } = await api.delete(`/sales/productos/${id}/`);
    return data;
  },

  /**
   * FIX #1: Reactivar usando el endpoint de detalle normal con PATCH { activo: true }.
   * El backend SoftDeleteModelViewSet lo maneja nativamente — no existe /reactivar/.
   */
  reactivate: async (id: number): Promise<Producto> => {
    const { data } = await api.patch<Producto>(`/sales/productos/${id}/`, {
      activo: true,
    });
    return data;
  },

  /** Obtener valores únicos de campaña (para filtros) */
  getCampanas: async (): Promise<string[]> => {
    const { data } = await api.get("/sales/productos/", {
      params: { page_size: 1000 },
    });

    const items: Producto[] = Array.isArray(data) ? data : (data.results ?? []);
    return [...new Set<string>(items.map((p) => p.nombre_campana))].sort();
  },
};
