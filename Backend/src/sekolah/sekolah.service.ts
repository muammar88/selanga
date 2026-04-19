import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import moment from 'moment';
import 'moment/locale/id';

moment.locale('id');

@Injectable()
export class SekolahService {
  constructor(private prisma: PrismaService) {}

  async index(uuid: string) {
    try {
      const userInfo = {};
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

      const sekolah = await this.prisma.sekolah.findUnique({
        where: { uuid },
      });

      if (!sekolah) {
        throw new NotFoundException('Sekolah tidak ditemukan');
      }

      const {
        password,
        created_at,
        updated_at,
        id,
        meta,
        username,
        ...resultSekolah
      } = sekolah;

      const resultSekolahTo = {
        ...resultSekolah,
        subscription_end_at: resultSekolah.subscription_end_at
          ? moment(resultSekolah.subscription_end_at).format('DD MMMM YYYY')
          : null,
      };

      return {
        message: 'Success',
        data: { menus: result, sekolah: resultSekolahTo, userInfo },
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

  async getSekolahId(uuid: string): Promise<number> {
    const sekolah = await this.prisma.sekolah.findUnique({
      where: { uuid },
      select: { id: true },
    });

    if (!sekolah) {
      throw new NotFoundException('Sekolah tidak ditemukan');
    }

    return sekolah.id;
  }
}
