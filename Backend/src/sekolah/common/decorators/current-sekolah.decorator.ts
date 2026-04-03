import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const CurrentSekolah = createParamDecorator(
  (data: string, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user;

    console.log('=============== AUTH ===============');
    console.log(user);
    console.log('=============== AUTH ===============');

    return data ? user?.[data] : user;
  },
);
