import { JardDigitalLogo } from "@/components/JardDigitalLogo";
import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  LogOut,
  Menu,
  ChevronDown,
  LayoutDashboard,
  Users,
  Settings,
  ShoppingBag,
  Building2,
  Check,
  Moon,
  Sun,
  Laptop,
  Wallet,
  Newspaper,
} from "lucide-react";
import { cn } from "@/lib/utils";

import { useAuth } from "@/features/auth/context/useAuth";
import { useTheme } from "@/components/ThemeProvider";
import { useChatUnreadTotal } from "@/features/chat/context/useChatRealtime";
import type { RoleCode, Workspace } from "@/features/auth/types";

interface RouteItem {
  label: string;
  href: string;
  roles: RoleCode[];
  disabled?: boolean;
}
interface RouteSection {
  title: string;
  Icon: React.FC<{ size?: number; className?: string }>;
  collapsible: boolean;
  items: RouteItem[];
}

export const SECTIONS: RouteSection[] = [
  {
    title: "Operaciones",
    Icon: LayoutDashboard,
    collapsible: false,
    items: [
      {
        label: "Dashboard",
        href: "/dashboard",
        roles: [
          "DUENO",
          "SUPERVISOR",
          "COORDINADOR",
          "RRHH",
          "BACKOFFICE",
          "ASESOR",
          "SEGUIMIENTO",
        ],
      },
      {
        label: "Chat interno",
        href: "/chat",
        roles: [
          "DUENO",
          "SUPERVISOR",
          "COORDINADOR",
          "RRHH",
          "BACKOFFICE",
          "ASESOR",
          "SEGUIMIENTO",
        ],
      },
    ],
  },
  {
    title: "Actualidad",
    Icon: Newspaper,
    collapsible: true,
    items: [
      {
        label: "Noticias",
        href: "/noticias",
        roles: [
          "ASESOR",
          "SUPERVISOR",
          "COORDINADOR",
          "RRHH",
          "BACKOFFICE",
          "DUENO",
        ],
      },
      {
        label: "Gestión de Noticias",
        href: "/noticias/admin",
        roles: ["DUENO", "COORDINADOR", "RRHH"],
      },
      {
        label: "Promociones",
        href: "/promociones",
        roles: ["ASESOR", "SUPERVISOR", "COORDINADOR", "BACKOFFICE", "DUENO"],
      },
      {
        label: "Gestión de Promos",
        href: "/promociones/admin",
        roles: ["DUENO", "COORDINADOR", "BACKOFFICE"],
      },
    ],
  },
  {
    title: "Comercial",
    Icon: ShoppingBag,
    collapsible: true,
    items: [
      { label: "Mis Ventas", href: "/sales", roles: ["ASESOR"] },
      {
        label: "Gestión de Ventas",
        href: "/sales",
        roles: ["BACKOFFICE", "SUPERVISOR", "COORDINADOR", "DUENO"],
      },
      {
        label: "Mi Seguimiento",
        href: "/tracking",
        roles: ["ASESOR"],
      },
      {
        label: "Seguimiento",
        href: "/tracking",
        roles: ["SEGUIMIENTO", "DUENO"],
      },
    ],
  },
  {
    title: "Finanzas",
    Icon: Wallet,
    collapsible: true,
    items: [
      {
        label: "Mi Pago",
        href: "/finances/me",
        roles: ["ASESOR"],
      },
      {
        label: "Gestión de Planillas",
        href: "/finances/planillas",
        roles: ["DUENO", "RRHH", "COORDINADOR"],
      },
    ],
  },
  {
    title: "Capital Humano",
    Icon: Users,
    collapsible: true,
    items: [
      {
        label: "Colaboradores",
        href: "/users",
        roles: ["DUENO", "SUPERVISOR", "RRHH"],
      },
      {
        label: "Asistencia",
        href: "/attendance",
        roles: ["DUENO", "RRHH"],
      },
    ],
  },
  {
    title: "Configuración",
    Icon: Settings,
    collapsible: true,
    items: [
      {
        label: "Sucursales",
        href: "/configuracion/sucursales",
        roles: ["DUENO"],
      },
      {
        label: "Modalidades",
        href: "/configuracion/modalidades",
        roles: ["DUENO"],
      },
      { label: "Roles", href: "/configuracion/roles", roles: ["DUENO"] },
      {
        label: "Módulos",
        href: "/configuracion/modulos",
        roles: ["DUENO"],
      },
      {
        label: "Productos",
        href: "/configuracion/productos",
        roles: ["DUENO"],
      },
      {
        label: "Reglas de Comisión",
        href: "/configuracion/reglas-comision",
        roles: ["DUENO"],
      },
    ],
  },
];

const NavItem = ({
  label,
  href,
  disabled,
  expanded,
  onClick,
  badgeCount = 0,
}: {
  label: string;
  href: string;
  disabled?: boolean;
  expanded: boolean;
  onClick?: () => void;
  badgeCount?: number;
}) => {
  const { pathname } = useLocation();
  const isActive = pathname === href || pathname.startsWith(href + "/");
  const badgeLabel = badgeCount > 99 ? "99+" : String(badgeCount);

  if (disabled) {
    return (
      <div
        className={cn(
          "flex items-center rounded-lg text-[13px] text-muted-foreground/50 cursor-not-allowed",
          expanded ? "gap-2.5 px-3 py-1.5" : "justify-center py-1.5",
        )}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0 opacity-50" />
        {expanded && (
          <>
            <span className="flex-1 truncate">{label}</span>
            <span className="text-[10px] font-mono uppercase tracking-wider bg-muted px-1.5 py-0.5 rounded text-muted-foreground">
              Pronto
            </span>
          </>
        )}
      </div>
    );
  }
  return (
    <Link
      to={href}
      onClick={onClick}
      className={cn(
        "relative flex items-center rounded-lg text-[13px] text-muted-foreground transition-all duration-150 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
        expanded ? "gap-2.5 px-3 py-1.5" : "justify-center py-2",
        isActive &&
        "bg-primary/10 text-primary font-medium hover:text-primary hover:bg-primary/15",
      )}
      title={
        !expanded
          ? badgeCount > 0
            ? `${label} (${badgeLabel})`
            : label
          : undefined
      }
    >
      {!expanded ? (
        <span className="font-semibold text-[10px] uppercase">
          {label.substring(0, 1)}
        </span>
      ) : (
        <span
          className={cn(
            "w-1.5 h-1.5 rounded-full shrink-0 transition-colors",
            isActive ? "bg-primary" : "bg-current opacity-50",
          )}
        />
      )}
      {expanded && <span className="flex-1 truncate">{label}</span>}
      {badgeCount > 0 && (
        <span
          className={cn(
            "min-w-4 h-4 px-1 rounded-full bg-sky-500 text-white text-[10px] font-bold flex items-center justify-center",
            !expanded &&
            "absolute top-0.5 right-0.5 min-w-3.5 h-3.5 px-0.5 text-[9px]",
          )}
        >
          {badgeLabel}
        </span>
      )}
    </Link>
  );
};

const NavSection = ({
  section,
  expanded,
  onClickItem,
  chatUnread = 0,
}: {
  section: RouteSection;
  expanded: boolean;
  onClickItem?: () => void;
  chatUnread?: number;
}) => {
  const [open, setOpen] = useState(true);
  const visibleItems = section.items;
  if (visibleItems.length === 0) return null;

  return (
    <div className="mb-1 overflow-hidden">
      {section.collapsible ? (
        <button
          type="button"
          className={cn(
            "flex items-center w-full rounded-lg bg-transparent hover:bg-sidebar-accent transition-colors text-muted-foreground hover:text-sidebar-accent-foreground cursor-pointer",
            expanded ? "gap-2.5 px-2.5 py-2" : "justify-center py-2",
          )}
          onClick={() => setOpen((v) => !v)}
          title={!expanded ? section.title : undefined}
        >
          <section.Icon size={16} className="shrink-0" />
          {expanded && (
            <>
              <span className="flex-1 text-left text-[11px] font-semibold uppercase tracking-wider font-mono truncate">
                {section.title}
              </span>
              <ChevronDown
                size={13}
                className={cn(
                  "transition-transform duration-200 shrink-0",
                  open && "rotate-180",
                )}
              />
            </>
          )}
        </button>
      ) : (
        <div className="flex items-center gap-2.5 px-2.5 py-2 w-full text-muted-foreground">
          <section.Icon size={16} className="shrink-0" />
          {expanded && (
            <span className="flex-1 text-left text-[11px] font-semibold uppercase tracking-wider font-mono truncate">
              {section.title}
            </span>
          )}
        </div>
      )}
      {open && (
        <div
          className={cn(
            "mt-0.5 flex flex-col gap-[1px]",
            expanded ? "pl-2" : "px-1",
          )}
        >
          {visibleItems.map((item) => (
            <NavItem
              key={item.href + item.label}
              {...item}
              expanded={expanded}
              onClick={onClickItem}
              badgeCount={item.href === "/chat" ? chatUnread : 0}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const WorkspaceSwitcher = ({ expanded }: { expanded: boolean }) => {
  const { user, activeWorkspace, selectWorkspace } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const workspaces: Workspace[] = user?.sucursales ?? [];

  // ---> CORRECCIÓN: RRHH y DUENO agregados para que vean la Vista Global en el Sidebar <---
  const esVistaGlobal =
    user?.rol?.codigo === "BACKOFFICE" ||
    user?.rol?.codigo === "COORDINADOR" ||
    user?.rol?.codigo === "SEGUIMIENTO" ||
    user?.rol?.codigo === "RRHH" ||
    user?.rol?.codigo === "DUENO";

  if (workspaces.length === 0 && !esVistaGlobal) return null;

  if (esVistaGlobal) {
    return (
      <div
        className={cn(
          "w-full rounded-lg border border-sidebar-border bg-transparent flex items-center gap-2.5 text-muted-foreground opacity-80 cursor-default",
          expanded ? "h-11 justify-start px-3" : "h-9 justify-center",
        )}
        title="Vista Global"
      >
        <Building2 size={14} className="shrink-0" />
        {expanded && (
          <div className="flex-1 overflow-hidden text-left">
            <span className="block text-[13px] font-medium text-sidebar-foreground truncate leading-snug">
              Vista Global
            </span>
            <span className="block text-[10px] text-muted-foreground font-mono uppercase tracking-wider truncate">
              Todos los accesos
            </span>
          </div>
        )}
      </div>
    );
  }

  const handleSelect = (ws: Workspace) => {
    selectWorkspace(ws);
    setOpen(false);
    navigate(0);
  };

  return (
    <div className="relative">
      {/* ... El resto de WorkspaceSwitcher se mantiene idéntico ... */}
      <button
        type="button"
        className={cn(
          "w-full rounded-lg border border-sidebar-border bg-transparent flex items-center gap-2.5 text-muted-foreground transition-all duration-150 overflow-hidden hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
          expanded ? "h-11 justify-start px-3" : "h-9 justify-center",
          open &&
          "border-primary/30 bg-primary/5 text-primary hover:text-primary hover:bg-primary/5",
        )}
        onClick={() => setOpen((v) => !v)}
        title={!expanded ? activeWorkspace?.nombre_sucursal : undefined}
      >
        <Building2 size={14} className="shrink-0" />
        {expanded && (
          <>
            <div className="flex-1 overflow-hidden text-left">
              <span className="block text-[13px] font-medium text-sidebar-foreground truncate leading-snug">
                {activeWorkspace?.nombre_sucursal ?? "Sin sede"}
              </span>
              <span className="block text-[10px] text-muted-foreground font-mono uppercase tracking-wider truncate">
                {activeWorkspace?.nombre_modalidad ?? "—"}
              </span>
            </div>
            <ChevronDown
              size={12}
              className={cn(
                "shrink-0 transition-transform duration-200",
                open && "rotate-180",
              )}
            />
          </>
        )}
      </button>

      {open && expanded && (
        <div className="absolute bottom-[calc(100%+6px)] left-0 w-full bg-popover border border-border rounded-xl p-2 shadow-xl animate-in slide-in-from-bottom-2 duration-200 z-50">
          <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground px-2 pt-1 pb-2 m-0">
            Cambiar sede
          </p>
          {workspaces.map((ws) => {
            const isActive =
              ws.id_modalidad_sede === activeWorkspace?.id_modalidad_sede;
            return (
              <button
                key={ws.id_modalidad_sede}
                type="button"
                className={cn(
                  "w-full p-2.5 rounded-lg border-none flex items-center gap-2 text-left transition-colors hover:bg-muted text-popover-foreground",
                  isActive && "bg-primary/10 text-primary hover:bg-primary/15",
                )}
                onClick={() => handleSelect(ws)}
              >
                <div className="flex-1 overflow-hidden">
                  <span className="block text-[13px] font-medium truncate">
                    {ws.nombre_sucursal}
                  </span>
                  <span className="block text-[10px] text-muted-foreground font-mono uppercase tracking-wider truncate">
                    {ws.nombre_modalidad}
                  </span>
                </div>
                {isActive && (
                  <Check size={14} className="text-primary shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface SidebarProps {
  expanded: boolean;
  setExpanded: (val: boolean) => void;
  mobileOpen: boolean;
  setMobileOpen: (val: boolean) => void;
}

export const Sidebar = ({
  expanded,
  setExpanded,
  mobileOpen,
  setMobileOpen,
}: SidebarProps) => {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const roleCode = (user?.rol?.codigo ?? "ASESOR") as RoleCode;
  const chatUnread = useChatUnreadTotal();

  // Filtrar SECTIONS por módulo y luego por roles en items
  const visibleSections = SECTIONS.map((section) => {
    const permittedModules = user?.modulos_permitidos ?? [];
    const hasExplicitModules = permittedModules.length > 0;

    // Si el usuario tiene modulos_permitidos configurados (> 0), usamos la base de datos
    // Si no tiene ninguno (array vacío o undefined), usamos la configuración por defecto del código
    const hasModuleAccess = hasExplicitModules
      ? permittedModules.includes(section.title) ||
      section.items.some((i) => permittedModules.includes(i.label))
      : section.items.some(
        (item) => item.roles.length === 0 || item.roles.includes(roleCode),
      );

    if (!hasModuleAccess) return null;

    // Si tiene acceso explícito, filtramos las sub-páginas evaluando si fueron seleccionadas.
    // (Si el padre está explícitamente seleccionado, le mostramos todas las sub-páginas, o solo las marcadas).
    // Caso contrario (fallback por defecto), filtramos por item.roles
    const visibleItems = hasExplicitModules
      ? section.items.filter(
        (i) =>
          permittedModules.includes(i.label) ||
          permittedModules.includes(section.title),
      )
      : section.items.filter(
        (item) => item.roles.length === 0 || item.roles.includes(roleCode),
      );

    if (visibleItems.length === 0) return null;

    return { ...section, items: visibleItems };
  }).filter(Boolean) as RouteSection[];

  const cycleTheme = () => {
    if (theme === "light") setTheme("dark");
    else if (theme === "dark") setTheme("system");
    else setTheme("light");
  };

  const getThemeIcon = () => {
    if (theme === "light") return <Sun size={14} className="shrink-0" />;
    if (theme === "dark") return <Moon size={14} className="shrink-0" />;
    return <Laptop size={14} className="shrink-0" />;
  };

  const getThemeLabel = () => {
    if (theme === "light") return "Modo Claro";
    if (theme === "dark") return "Modo Oscuro";
    return "Tema del Sistema";
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-background/80 z-40 backdrop-blur-sm lg:hidden transition-opacity duration-300"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={cn(
          "fixed left-0 top-0 h-screen bg-sidebar border-r border-sidebar-border z-50 flex flex-col font-sans transition-all duration-300 ease-in-out shadow-2xl lg:shadow-none",
          expanded ? "w-[240px]" : "w-[72px]",
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
        )}
      >
        <div
          className={cn(
            "relative flex h-[72px] shrink-0 items-center justify-center border-b border-sidebar-border transition-all duration-300",
          )}
        >
          {expanded && <JardDigitalLogo />}
          <button
            type="button"
            className={cn(
              "hidden h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground lg:flex",
              expanded && "absolute right-2 top-1/2 -translate-y-1/2",
            )}
            onClick={() => setExpanded(!expanded)}
          >
            <Menu size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto flex flex-col [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-border [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-muted-foreground/50">
          {user && (
            <div
              className={cn(
                "p-4 border-b border-sidebar-border flex items-center gap-3 overflow-hidden shrink-0",
                !expanded && "justify-center",
              )}
            >
              <div className="w-[32px] h-[32px] rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-[12px] font-bold text-primary shrink-0">
                {user.nombre_completo.substring(0, 2).toUpperCase()}
              </div>
              {expanded && (
                <div className="overflow-hidden flex-1">
                  <span className="block text-[13px] font-semibold text-sidebar-foreground truncate">
                    {user.nombre_completo}
                  </span>
                  <span className="block text-[10px] text-muted-foreground font-mono uppercase tracking-wider truncate mt-0.5">
                    {user.rol?.codigo}
                  </span>
                </div>
              )}
            </div>
          )}

          <nav className="flex-1 p-3 flex flex-col gap-1">
            {visibleSections.map((section) => (
              <NavSection
                key={section.title}
                section={section}
                expanded={expanded}
                onClickItem={() => setMobileOpen(false)}
                chatUnread={chatUnread}
              />
            ))}
          </nav>

          <div className="mt-auto border-t border-sidebar-border p-3 flex flex-col gap-2 shrink-0">
            <WorkspaceSwitcher expanded={expanded} />

            <button
              type="button"
              className={cn(
                "group w-full h-9 rounded-lg border border-transparent bg-transparent flex items-center gap-2.5 text-muted-foreground font-sans text-[13px] transition-all hover:bg-sidebar-accent hover:text-sidebar-accent-foreground overflow-hidden whitespace-nowrap",
                expanded ? "justify-start px-3" : "justify-center",
              )}
              onClick={cycleTheme}
            >
              {getThemeIcon()}
              {expanded && <span>{getThemeLabel()}</span>}
            </button>

            <button
              type="button"
              className={cn(
                "group w-full h-9 rounded-lg border border-sidebar-border bg-transparent flex items-center gap-2.5 text-muted-foreground font-sans text-[13px] transition-all hover:bg-destructive/10 hover:border-destructive/30 hover:text-destructive overflow-hidden whitespace-nowrap",
                expanded ? "justify-start px-3" : "justify-center",
              )}
              onClick={logout}
            >
              <LogOut
                size={14}
                className="shrink-0 group-hover:-translate-x-0.5 transition-transform"
              />
              {expanded && "Cerrar sesión"}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
