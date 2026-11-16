import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/** Mengambil identitas pengguna mobile yang sudah divalidasi strategy. */
export const CurrentMobileUser = createParamDecorator(
  (data: string | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user;
    return data ? user?.[data] : user;
  },
);
