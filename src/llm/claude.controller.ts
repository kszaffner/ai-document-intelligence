import { Controller, Post } from '@nestjs/common';
import { ClaudeService } from './claude.service.js';

const SMOKE_TEST_PROMPT = 'Explain what an LLM is in two sentences.';

@Controller('ai')
export class ClaudeController {
  constructor(private readonly claudeService: ClaudeService) {}

  @Post('smoke-test')
  async smokeTest() {
    return this.claudeService.generateText(SMOKE_TEST_PROMPT);
  }
}
