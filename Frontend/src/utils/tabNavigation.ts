import type {
  Navigation,
  NavigationMenu,
  NavigationSubmenu,
  NavigationTab,
} from '@/types/navigation';

export interface NavigationLocation {
  menu: NavigationMenu;
  submenu: NavigationSubmenu | null;
  tabs: NavigationTab[];
}

export function findNavigationLocation(
  navigation: Navigation | undefined,
  path: string,
): NavigationLocation | null {
  if (!navigation?.length || !path) return null;

  for (const menu of navigation) {
    if (menu.tabs?.some((tab) => tab.path === path)) {
      return { menu, submenu: null, tabs: menu.tabs };
    }

    for (const submenu of menu.submenus ?? []) {
      if (submenu.tabs?.some((tab) => tab.path === path)) {
        return { menu, submenu, tabs: submenu.tabs };
      }
    }
  }

  return null;
}

export function findInitialTabGroup(navigation: Navigation | undefined): NavigationTab[] | null {
  if (!navigation?.length) return null;

  for (const menu of navigation) {
    if (menu.tabs?.length) return menu.tabs;

    for (const submenu of menu.submenus ?? []) {
      if (submenu.tabs?.length) return submenu.tabs;
    }
  }

  return null;
}
