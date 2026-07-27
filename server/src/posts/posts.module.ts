import { Module } from '@nestjs/common';
import { MeModule } from '../me/me.module';
import { PostsController } from './posts.controller';
import { PostsService } from './posts.service';

@Module({
  imports: [MeModule],
  controllers: [PostsController],
  providers: [PostsService],
})
export class PostsModule {}
