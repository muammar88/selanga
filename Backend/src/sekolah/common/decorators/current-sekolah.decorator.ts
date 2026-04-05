import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const CurrentSekolah = createParamDecorator(
  (data: string, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user;

    console.log('=============== AUTH SEKOLAH ===============');
    console.log(user);
    console.log('=============== AUTH SEKOLAH ===============');

    return data ? user?.[data] : user;
  },
);
