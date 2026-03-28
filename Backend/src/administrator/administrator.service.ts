import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class AdministratorService {
  constructor(private prisma: PrismaService) {}

  async index() {
    const tabs = await this.prisma.tabAdmin.findMany();
    const tabMap = new Map(tabs.map((t) => [t.id, t]));

    const menus = await this.prisma.menuAdmin.findMany({
      include: {
        subMenusAdmin: true,
      },
    });

    const result = menus.map((menu) => {
      const tabs = menu.tab
        ? JSON.parse(menu.tab)
            .map((t: { id: number }) => tabMap.get(t.id))
            .filter(Boolean)
            .map(
              (t: {
                id: number;
                name: string;
                path: string;
                icon: string;
              }) => ({
                id: t.id,
                name: t.name,
                path: t.path,
                icon: t.icon,
              }),
            )
        : [];

      const subMenus = menu.subMenusAdmin.map((sub) => {
        const subTabs = sub.tab
          ? JSON.parse(sub.tab)
              .map((t) => tabMap.get(t.id))
              .filter(Boolean)
              .map((t) => ({
                id: t.id,
                name: t.name,
                path: t.path,
                icon: t.icon,
              }))
          : [];

        return {
          ...sub,
          tabs: subTabs,
        };
      });

      const { tab, subMenusAdmin, ...menuRest } = menu;

      return {
        ...menuRest,
        tabs,
        submenus: subMenus,
      };
    });

    if (result.length > 0) {
      return {
        message: 'Success',
        data: result,
      };
    }

    throw new NotFoundException('Data tidak ditemukan');
  }
}
