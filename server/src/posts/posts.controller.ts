import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiParam, ApiTags } from '@nestjs/swagger';
import type { SessionUser } from '../auth/auth.service';
import { CurrentSession } from '../auth/current-session.decorator';
import { PostDto } from './dto/post.dto';
import { ReactionSummaryDto } from './dto/reaction-summary.dto';
import { ToggleReactionDto } from './dto/toggle-reaction.dto';
import { PostsService } from './posts.service';

@ApiTags('posts')
@Controller('posts')
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @Get()
  @ApiOkResponse({ type: PostDto, isArray: true })
  findAll(@CurrentSession() session: SessionUser) {
    return this.postsService.findAll(session.employeeId);
  }

  @Post(':id/reactions')
  @HttpCode(HttpStatus.OK)
  @ApiParam({ name: 'id', type: String })
  @ApiBody({ type: ToggleReactionDto })
  @ApiOkResponse({ type: ReactionSummaryDto, isArray: true })
  toggleReaction(
    @CurrentSession() session: SessionUser,
    @Param('id') id: string,
    @Body() dto: ToggleReactionDto,
  ) {
    return this.postsService.toggleReaction(session.employeeId, id, dto.emoji);
  }
}
