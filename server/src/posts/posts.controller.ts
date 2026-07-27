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
  findAll() {
    return this.postsService.findAll();
  }

  @Post(':id/reactions')
  @HttpCode(HttpStatus.OK)
  @ApiParam({ name: 'id', type: String })
  @ApiBody({ type: ToggleReactionDto })
  @ApiOkResponse({ type: ReactionSummaryDto, isArray: true })
  toggleReaction(@Param('id') id: string, @Body() dto: ToggleReactionDto) {
    return this.postsService.toggleReaction(id, dto.emoji);
  }
}
