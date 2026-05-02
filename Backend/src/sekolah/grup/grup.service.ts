import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateGrupDto } from './dto/create-grup.dto';
import { UpdateGrupDto } from './dto/update-grup.dto';
import { GrupEntity } from './entities/grup.entity';

import moment from 'moment';
import 'moment/locale/id';

moment.locale('id');

@Injectable()
export class GrupService {
  constructor(private prisma: PrismaService) {}

  async findAll(
    sekolah_id: number,
    search?: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<{ data: { list: GrupEntity[]; total: number } }> {
    try {
      const skip = (page - 1) * limit;

      const where: Prisma.GroupSekolahWhereInput = {
        sekolah_id,
        ...(search
          ? { name: { contains: search, mode: 'insensitive' as const } }
          : {}),
      };

      const [groups, total] = await Promise.all([
        this.prisma.groupSekolah.findMany({
          where,
          orderBy: {
            created_at: 'desc',
          },
          skip,
          take: Number(limit),
        }),
        this.prisma.groupSekolah.count({ where }),
      ]);

      return {
        data: {
          list: plainToInstance(
            GrupEntity,
            groups.map((group) => ({
              ...group,
              updated_at: group.updated_at
                ? moment(group.updated_at).format('DD MMMM YYYY HH:mm')
                : null,
            })),
          ),
          total,
        },
      };
    } catch (error) {
      console.error('Error at findAll:', error);
      throw new InternalServerErrorException(
        'Gagal mengambil data grup sekolah',
      );
    }
  }

  async findOne(id: number, sekolah_id?: number): Promise<GrupEntity> {
    try {
      const group = await this.prisma.groupSekolah.findFirst({
        where: { id, ...(sekolah_id ? { sekolah_id } : {}) },
      });

      if (!group) {
        throw new NotFoundException(`Grup dengan ID ${id} tidak ditemukan`);
      }

      return plainToInstance(GrupEntity, group);
    } catch (error) {
      console.error('Error at findOne:', error);
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException('Gagal mengambil detail grup');
    }
  }

  async create(
    sekolah_id: number,
    createGrupDto: CreateGrupDto,
    user: any,
  ): Promise<GrupEntity> {
    try {
      if (createGrupDto.access) {
        await this.validateAccess(createGrupDto.access, user);
      }

      const group = await this.prisma.groupSekolah.create({
        data: {
          sekolah_id,
          name: createGrupDto.name,
          access: createGrupDto.access
            ? (createGrupDto.access as Prisma.InputJsonValue)
            : Prisma.JsonNull,
        },
      });

      return plainToInstance(GrupEntity, group);
    } catch (error) {
      console.error('Error at create:', error);
      if (error instanceof InternalServerErrorException) throw error;
      throw new InternalServerErrorException('Gagal membuat data grup');
    }
  }

  async update(
    group: GrupEntity,
    updateGrupDto: UpdateGrupDto,
    user: any,
  ): Promise<GrupEntity> {
    try {
      if (updateGrupDto.access) {
        await this.validateAccess(updateGrupDto.access, user);
      }

      const data: Prisma.GroupSekolahUpdateInput = {
        name: updateGrupDto.name,
      };

      if (updateGrupDto.access !== undefined) {
        data.access = updateGrupDto.access as Prisma.InputJsonValue;
      }

      const updated = await this.prisma.groupSekolah.update({
        where: { id: group.id },
        data,
      });

      return plainToInstance(GrupEntity, updated);
    } catch (error) {
      console.error('Error at update:', error);
      if (error instanceof InternalServerErrorException) throw error;
      throw new InternalServerErrorException('Gagal memperbarui data grup');
    }
  }

  private async validateAccess(access: any, user: any) {
    // 1. Always check if 'Pengaturan' is included
    if (access.menus && access.menus.length > 0) {
      const pengaturanMenu = await this.prisma.menu.findFirst({
        where: { name: 'Pengaturan' },
      });

      if (pengaturanMenu && access.menus.includes(pengaturanMenu.id)) {
        throw new InternalServerErrorException(
          'Menu Pengaturan hanya untuk super admin',
        );
      }
    }

    // 2. If user is pegawai, they can only assign menus they have
    if (user.role === 'pegawai') {
      const userSekolah = await this.prisma.userSekolah.findFirst({
        where: {
          pegawai_id: user.id,
          sekolah_id: user.sekolah_id,
        },
        include: {
          groupSekolah: true,
        },
      });

      if (!userSekolah) {
        throw new InternalServerErrorException('Data pengguna tidak ditemukan');
      }

      const userAccess: {
        menus: number[];
        submenus: number[];
        tabs: number[];
      } = (userSekolah.access as any) || (userSekolah.groupSekolah?.access as any);

      if (!userAccess) {
        throw new InternalServerErrorException('Anda tidak memiliki hak akses');
      }

      // Check menus
      if (access.menus) {
        for (const menuId of access.menus) {
          if (!userAccess.menus.includes(menuId)) {
            throw new InternalServerErrorException(
              'Anda tidak memiliki akses ke salah satu menu yang dipilih',
            );
          }
        }
      }

      // Check submenus
      if (access.submenus) {
        for (const subId of access.submenus) {
          if (!userAccess.submenus.includes(subId)) {
            throw new InternalServerErrorException(
              'Anda tidak memiliki akses ke salah satu sub-menu yang dipilih',
            );
          }
        }
      }

      // Check tabs
      if (access.tabs) {
        for (const tabId of access.tabs) {
          if (!userAccess.tabs.includes(tabId)) {
            throw new InternalServerErrorException(
              'Anda tidak memiliki akses ke salah satu tab yang dipilih',
            );
          }
        }
      }
    }
  }

  async remove(group: GrupEntity): Promise<void> {
    try {
      await this.prisma.groupSekolah.delete({
        where: { id: group.id },
      });
    } catch (error) {
      console.error('Error at remove:', error);
      throw new InternalServerErrorException('Gagal menghapus data grup');
    }
  }

  async getMenus(user: any) {
    try {
      const tabs = await this.prisma.tab.findMany();
      const tabMap = new Map(tabs.map((t) => [t.id, t]));

      const menus = await this.prisma.menu.findMany({
        include: {
          submenus: true,
        },
        where: {
          name: {
            not: 'Pengaturan',
          },
        },
      });

      let userAccess: { menus: number[]; submenus: number[]; tabs: number[] } | null = null;
      if (user.role === 'pegawai') {
        const userSekolah = await this.prisma.userSekolah.findFirst({
          where: {
            pegawai_id: user.id,
            sekolah_id: user.sekolah_id,
          },
          include: {
            groupSekolah: true,
          },
        });

        if (userSekolah) {
          // Access is prioritized from UserSekolah, then GroupSekolah
          userAccess = (userSekolah.access as any) || (userSekolah.groupSekolah?.access as any);
        }
      }

      const result = menus
        .map((menu) => {
          // If user has limited access, check if they have access to this menu
          if (userAccess && !userAccess.menus.includes(menu.id)) {
            return null;
          }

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
                .filter((t: any) => {
                   // Filter tabs if user has limited access
                   if (userAccess && !userAccess.tabs.includes(t.id)) {
                     return false;
                   }
                   return true;
                })
            : [];

          const mappedSubMenus = menu.submenus
            .map((sub) => {
              // Check sub-menu access
              if (userAccess && !userAccess.submenus.includes(sub.id)) {
                return null;
              }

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
                    .filter((t: any) => {
                       // Filter tabs if user has limited access
                       if (userAccess && !userAccess.tabs.includes(t.id)) {
                         return false;
                       }
                       return true;
                    })
                : [];

              return {
                ...sub,
                tabs: subTabs,
              };
            })
            .filter(Boolean);

          const { tab, submenus, ...menuRest } = menu;

          return {
            ...menuRest,
            tabs: menuTabs,
            submenus: mappedSubMenus,
          };
        })
        .filter(Boolean);

      return {
        message: 'Success',
        data: result,
      };
    } catch (error) {
      console.error('Error at getMenus:', error);
      throw new InternalServerErrorException('Gagal mengambil data menu');
    }
  }
}
