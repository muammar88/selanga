import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { AdminAccessPolicyService } from './admin-access-policy.service';

type RawTab = { id: number; name: string | null; path: string | null; icon: string | null };

@Injectable()
export class AdminNavigationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly policy: AdminAccessPolicyService,
  ) {}

  async forAdmin(adminId: number) {
    const access = await this.policy.effectiveAccess(adminId);
    const allowed = new Set(access.allowedTabPaths);
    const [tabs, menus] = await this.prisma.$transaction([
      this.prisma.tabAdmin.findMany(),
      this.prisma.menuAdmin.findMany({ include: { subMenusAdmin: true } }),
    ]);
    const tabMap = new Map(tabs.map((tab) => [tab.id, tab]));
    const projectTabs = (value: string | null) =>
      this.parseTabReferences(value)
        .map((id) => tabMap.get(id))
        .filter(
          (tab): tab is (typeof tabs)[number] =>
            Boolean(tab?.path && allowed.has(tab.path)),
        )
        .map((tab) => this.toTab(tab));

    const result = menus
      .map((menu) => {
        const menuTabs = projectTabs(menu.tab);
        const submenus = menu.subMenusAdmin
          .map((submenu) => ({
            ...submenu,
            tabs: projectTabs(submenu.tab),
          }))
          .filter((submenu) => submenu.tabs.length > 0);
        const { tab, subMenusAdmin, ...menuRest } = menu;
        return {
          ...menuRest,
          tabs: menuTabs,
          submenus,
        };
      })
      .filter((menu) => menu.tabs.length > 0 || menu.submenus.length > 0);

    return {
      message: 'Success',
      data: result,
    };
  }

  async accessCatalog() {
    const [tabs, menus] = await this.prisma.$transaction([
      this.prisma.tabAdmin.findMany(),
      this.prisma.menuAdmin.findMany({ include: { subMenusAdmin: true } }),
    ]);
    const tabMap = new Map(tabs.map((tab) => [tab.id, tab]));
    const projectTabs = (value: string | null) =>
      this.parseTabReferences(value)
        .map((id) => tabMap.get(id))
        .filter(
          (tab): tab is (typeof tabs)[number] =>
            Boolean(tab?.path && this.policy.isDelegatable(tab.path)),
        )
        .map((tab) => this.toTab(tab));
    const catalog = menus
      .map((menu) => {
        const menuTabs = projectTabs(menu.tab);
        const submenus = menu.subMenusAdmin
          .map((submenu) => ({
            ...submenu,
            tabs: projectTabs(submenu.tab),
          }))
          .filter((submenu) => submenu.tabs.length > 0);
        const { tab, subMenusAdmin, ...menuRest } = menu;
        return { ...menuRest, tabs: menuTabs, submenus };
      })
      .filter((menu) => menu.tabs.length > 0 || menu.submenus.length > 0);
    return { data: catalog };
  }

  private parseTabReferences(value: string | null): number[] {
    if (!value) return [];
    try {
      const parsed: unknown = JSON.parse(value);
      if (!Array.isArray(parsed)) {
        throw new Error('Referensi tab bukan array');
      }
      return parsed
        .map((entry) => (entry as { id?: unknown })?.id)
        .filter((id): id is number => Number.isSafeInteger(id) && Number(id) > 0);
    } catch {
      throw new NotFoundException('Referensi navigasi administrator tidak valid');
    }
  }

  private toTab(tab: RawTab) {
    return { id: tab.id, name: tab.name, path: tab.path, icon: tab.icon };
  }
}
