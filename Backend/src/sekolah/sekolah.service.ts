import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class SekolahService {
  constructor(private prisma: PrismaService) {}

  async index() {
    try {
      const tabs = await this.prisma.tab.findMany();
      const tabMap = new Map(tabs.map((t) => [t.id, t]));

      const menus = await this.prisma.menu.findMany({
        include: {
          submenus: true,
        },
      });

      const result = menus.map((menu) => {
        const menuTabs = menu.tab
          ? JSON.parse(menu.tab)
              .map((t: { id: number }) => tabMap.get(t.id))
              .filter(Boolean)
              .map((t: any) => ({
                id: t.id,
                name: t.name,
                path: t.path,
                icon: t.icon,
              }))
          : [];

        const mappedSubMenus = menu.submenus.map((sub) => {
          const subTabs = sub.tab
            ? JSON.parse(sub.tab)
                .map((t: any) => tabMap.get(t.id))
                .filter(Boolean)
                .map((t: any) => ({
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

        const { tab, submenus, ...menuRest } = menu;

        return {
          ...menuRest,
          tabs: menuTabs,
          submenus: mappedSubMenus,
        };
      });

      return {
        message: 'Success',
        data: result,
      };
    } catch (error) {
      throw new NotFoundException('Data tidak ditemukan');
    }
  }

  async findOneByUUID(uuid: string) {
    try {
      const sekolah = await this.prisma.sekolah.findUnique({
        where: { uuid },
      });

      if (!sekolah) {
        throw new NotFoundException(
          `Sekolah dengan UUID ${uuid} tidak ditemukan`,
        );
      }

      return sekolah;
    } catch (error) {
      if (error instanceof NotFoundException) throw error;

      throw new InternalServerErrorException('Gagal mengambil detail sekolah');
    }
  }
}
