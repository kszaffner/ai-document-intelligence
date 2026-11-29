import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Anthropic from '@anthropic-ai/sdk';
import type { Env } from '../config/env.schema.js';

@Injectable()
export class ClaudeService {
  private readonly client: Anthropic;
  private readonly model: string;
  private readonly maxTokens: number;

  constructor(private readonly configService: ConfigService<Env, true>) {
    this.client = new Anthropic({
      apiKey: this.configService.get('ANTHROPIC_API_KEY', { infer: true }),
      timeout: this.configService.get('AI_TIMEOUT', { infer: true }),
      maxRetries: 0,
    });
    this.model = this.configService.get('ANTHROPIC_MODEL', { infer: true });
    this.maxTokens = this.configService.get('AI_MAX_TOKENS', { infer: true });
  }

  async generateText(prompt: string) {
    const message = await this.client.messages.create({
      model: this.model,
      max_tokens: this.maxTokens,
      messages: [{ role: 'user', content: prompt }],
    });

    if (message.stop_reason === 'refusal') {
      throw new Error('Claude refused to answer this prompt');
    }

    const text = message.content.reduce<string[]>((texts, block) => {
      if (block.type === 'text') {
        texts.push(block.text);
      }
      return texts;
    }, []);

    return {
      text: text.join('\n'),
      usage: {
        inputTokens: message.usage.input_tokens,
        outputTokens: message.usage.output_tokens,
      },
      model: message.model,
    };
  }
}
