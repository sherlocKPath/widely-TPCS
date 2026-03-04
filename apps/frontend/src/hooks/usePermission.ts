import { useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import type { ModuleItem } from "@/types/auth";

/** Recursively search for a module by its path */
export function findModuleByPath(
  modules: ModuleItem[],
  path: string
): ModuleItem | undefined {
  for (const mod of modules) {
    if (mod.path === path) return mod;
    if (mod.children.length > 0) {
      const found = findModuleByPath(mod.children, path);
      if (found) return found;
    }
  }
  return undefined;
}

/**
 * Returns permission flags for a given module path.
 * Falls back to all-false if the module is not found.
 *
 * @example
 * const { canCreate, canEdit, canDelete } = usePermission('/permission/users')
 */
export function usePermission(modulePath: string) {
  const { modules } = useAuth();

  return useMemo(() => {
    const mod = findModuleByPath(modules, modulePath);
    const p = mod?.permissions;
    return {
      canAccess: p?.isAccess ?? false,
      canCreate: p?.isCreate ?? false,
      canEdit:   p?.isEdit   ?? false,
      canView:   p?.isView   ?? false,
      canDelete: p?.isDelete ?? false,
    };
  }, [modules, modulePath]);
}
