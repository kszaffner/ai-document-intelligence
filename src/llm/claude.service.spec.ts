import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.schema.js';
import { ClaudeService } from './claude.service.js';

const createMessage = vi.fn();

vi.mock('@anthropic-ai/sdk', () => ({
  default: vi.fn(function () {
    return { messages: { create: createMessage } };
  }),
}));

const config: Partial<Env> = {
  ANTHROPIC_API_KEY: 'test-key',
  ANTHROPIC_MODEL: 'test-model',
  AI_TIMEOUT: 5000,
  AI_MAX_TOKENS: 1024,
};

describe('ClaudeService', () => {
  let service: ClaudeService;

  beforeEach(() => {
    createMessage.mockReset();
    const configService = {
      get: (key: keyof Env) => config[key],
      getOrThrow: (key: keyof Env) => {
        const value = config[key];
        if (value === undefined) {
          throw new TypeError(`Configuration key "${key}" does not exist`);
        }
        return value;
      },
    } as unknown as ConfigService<Env, true>;
    service = new ClaudeService(configService);
  });

  it('should send the prompt with configured model and max tokens', async () => {
    createMessage.mockResolvedValue({
      content: [],
      stop_reason: 'end_turn',
      model: 'test-model',
      usage: { input_tokens: 1, output_tokens: 1 },
    });

    await service.generateText('Hello');

    expect(createMessage).toHaveBeenCalledWith({
      model: 'test-model',
      max_tokens: 1024,
      messages: [{ role: 'user', content: 'Hello' }],
    });
  });

  it('should return only text blocks with usage and model', async () => {
    createMessage.mockResolvedValue({
      content: [
        { type: 'thinking', thinking: '' },
        { type: 'text', text: 'First.' },
        { type: 'text', text: 'Second.' },
      ],
      stop_reason: 'end_turn',
      model: 'test-model',
      usage: { input_tokens: 12, output_tokens: 34 },
    });

    const result = await service.generateText('Hello');

    expect(result).toEqual({
      text: 'First.\nSecond.',
      usage: { inputTokens: 12, outputTokens: 34 },
      model: 'test-model',
    });
  });

  it('should throw when Claude refuses', async () => {
    createMessage.mockResolvedValue({
      content: [],
      stop_reason: 'refusal',
      model: 'test-model',
      usage: { input_tokens: 1, output_tokens: 0 },
    });

    await expect(service.generateText('Hello')).rejects.toThrow(
      'Claude refused to answer this prompt',
    );
  });

  it('should propagate provider errors', async () => {
    const providerError = new Error('Anthropic API unavailable');

    createMessage.mockRejectedValue(providerError);

    await expect(service.generateText('Hello')).rejects.toThrow(
      'Anthropic API unavailable',
    );
  });
});
