import Anthropic from '@anthropic-ai/sdk';
// import { envSchema } from '../config/env.schema.js';
//  const env = envSchema.parse(process.env);

// const apiKey = env.ANTHROPIC_API_KEY;
// const model = env.ANTHROPIC_MODEL;
// const timeout = env.AI_TIMEOUT;
// const max_tokens = env.AI_TEST_MAX_TOKENS;

const apiKey = process.env.ANTHROPIC_API_KEY || '';
const model = process.env.ANTHROPIC_MODEL || '';
const timeout = parseInt(process.env.AI_TIMEOUT || '');
const max_tokens = parseInt(process.env.AI_TEST_MAX_TOKENS || '');

if (!apiKey) {
  throw new Error('ANTHROPIC_API_KEY is not configured');
}

if (!model) {
  throw new Error('ANTHROPIC_MODEL is not configured');
}

if (!timeout) {
  throw new Error('AI_TIMEOUT is not configured');
}

if (!max_tokens) {
  throw new Error('AI_TEST_MAX_TOKENS is not configured');
}

const client = new Anthropic({
  apiKey,
  timeout,
});

async function main() {
  const message = await client.messages.create({
    model,
    max_tokens: 128,
    messages: [
      {
        role: 'user',
        content: 'Explain what an LLM is in two sentences.',
      },
    ],
  });

  const result = message.content.reduce<string[]>((texts, block) => {
    if (block.type === 'text') {
      texts.push(block.text);
    }
    return texts;
  }, []);

  console.dir(message.content, { depth: null });
}

main().catch((error: unknown) => {
  console.error('Anthropic API request failed');

  if (error instanceof Error) {
    console.error(error.message);
  }

  process.exitCode = 1;
});
