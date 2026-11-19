import {
  MiddlewareConsumer,
  Module,
  NestModule,
  RequestMethod,
} from '@nestjs/common';
import { PpdbPublicFilesMiddleware } from './ppdb-public-files.middleware';

@Module({})
export class PpdbPublicFilesSecurityModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(PpdbPublicFilesMiddleware).forRoutes({
      path: '{*splat}',
      method: RequestMethod.ALL,
    });
  }
}
