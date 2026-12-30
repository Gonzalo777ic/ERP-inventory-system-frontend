import type { MenuItem } from "@/api/services/accessService";

export type MenuNode = { item: MenuItem; children: MenuItem[] };

export type MenuScreen = { item: MenuItem; route: string; section: string | null };

export function buildMenuTree(items: MenuItem[]): MenuNode[] {
  const ordered = [...items].sort((a, b) => a.sortOrder - b.sortOrder);
  return ordered
    .filter((item) => item.parentKey == null)
    .map((item) => ({
      item,
      children: ordered.filter((child) => child.parentKey === item.key && child.route),
    }))
    .filter(({ item, children }) => item.route || children.length > 0);
}

/** Pantallas que la barra lateral muestra al usuario. */
export function menuScreens(items: MenuItem[]): MenuScreen[] {
  return buildMenuTree(items).flatMap(({ item, children }) =>
    item.route
      ? [{ item, route: item.route, section: null }]
      : children.map((child) => ({ item: child, route: child.route!, section: item.label })),
  );
}
