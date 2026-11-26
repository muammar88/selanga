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

  async index(uuid: string, idPegawai: number, role: string) {
    try {
      let allowedMenus: number[] = [];
      let allowedTabs: number[] = [];
      let allowedSubmenus: number[] = [];

      if (role !== 'admin') {
        const userInfo = await this.prisma.pegawai.findFirst({
          where: {
            id: idPegawai,
            sekolah: { uuid },
          },
          include: {
            sekolah: true,
            userSekolah: {
              include: {
                groupSekolah: true,
              },
            },
          },
        });

        const access = userInfo?.userSekolah?.[0]?.groupSekolah?.access as any;

        allowedMenus = (access?.menus ?? []).map(Number);
        allowedTabs = (access?.tabs ?? []).map(Number);
        allowedSubmenus = (access?.submenus ?? []).map(Number);
      }

      const tabs = await this.prisma.tab.findMany();

      const tabMap = new Map(tabs.map((t) => [t.id, t]));

      const menus = await this.prisma.menu.findMany({
        include: {
          submenus: true,
        },
      });

      const filteredMenus =
        role === 'admin'
          ? menus
          : menus.filter((m) => allowedMenus.includes(m.id));

      const result = filteredMenus.map((menu) => {
        // FILTER TAB MENU
        const menuTabs = menu.tab
          ? JSON.parse(menu.tab)
              .map((t: { id: any }) => tabMap.get(Number(t.id)))
              .filter(Boolean)
              .filter((t: any) =>
                role === 'admin' ? true : allowedTabs.includes(Number(t.id)),
              )
              .map((t: any) => ({
                id: t.id,
                name: t.name,
                path: t.path,
                icon: t.icon,
              }))
          : [];

        // FILTER SUBMENU
        const mappedSubMenus = menu.submenus
          .filter((sub) =>
            role === 'admin' ? true : allowedSubmenus.includes(sub.id),
          )
          .map((sub) => {
            // FILTER TAB SUBMENU
            const subTabs = sub.tab
              ? JSON.parse(sub.tab)
                  .map((t: any) => tabMap.get(Number(t.id)))
                  .filter(Boolean)
                  .filter((t: any) =>
                    role === 'admin'
                      ? true
                      : allowedTabs.includes(Number(t.id)),
                  )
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
        access_token: _accessToken,
        refresh_token: _refreshToken,
        telegram_bot_token: _telegramBotToken,
        telegram_chat_id: _telegramChatId,
        jwt_secret_sekolah: _jwtSecret,
        jwt_secret_expires_sekolah: _jwtSecretExpires,
        jwt_refresh_secret_sekolah: _jwtRefreshSecret,
        jwt_refresh_secret_expires_sekolah: _jwtRefreshSecretExpires,
        ...resultSekolah
      } = sekolah;

      const resultSekolahTo = {
        ...resultSekolah,
        meta,
        subscription_end_at: resultSekolah.subscription_end_at
          ? moment(resultSekolah.subscription_end_at).format('DD MMMM YYYY')
          : null,
      };

      return {
        message: 'Success',
        data: {
          menus: result,
          sekolah: resultSekolahTo,
        },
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
