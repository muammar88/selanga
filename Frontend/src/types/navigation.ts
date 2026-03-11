export interface NavigationTab {
  id: number;
  name: string;
  path: string;
  icon?: string;
}

export interface NavigationSubmenu {
  id: number;
  name: string;
  icon: string;
  path: string;
  tabs: NavigationTab[];
}

export interface NavigationMenu {
  id: number;
  name: string;
  icon: string;
  path: string;
  tabs: NavigationTab[];
  submenus: NavigationSubmenu[];
}

export type Navigation = NavigationMenu[];
