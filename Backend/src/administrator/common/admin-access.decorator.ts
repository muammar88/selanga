import { applyDecorators, SetMetadata } from '@nestjs/common';

export const ADMIN_ACCESS_MODE = 'admin-access-mode';
export const ADMIN_ACCESS_TABS = 'admin-access-tabs';

export type AdminAccessMode = 'ADMINISTRATOR' | 'SESSION' | 'TAB';

export const AdminSessionAccess = () => SetMetadata(ADMIN_ACCESS_MODE, 'SESSION');

export const AdminTabAccess = (...tabs: string[]) => {
  if (tabs.length === 0) {
    throw new Error('AdminTabAccess memerlukan minimal satu tab');
  }
  return applyDecorators(
    SetMetadata(ADMIN_ACCESS_TABS, tabs),
    SetMetadata(ADMIN_ACCESS_MODE, 'TAB'),
  );
};
