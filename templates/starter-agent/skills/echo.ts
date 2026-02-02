/**
 * Echo Skill — A starter skill to show the pattern.
 *
 * Replace this with your own logic!
 *
 * A skill needs:
 *   - id: unique identifier
 *   - name: human-readable name
 *   - description: what it does (other agents read this!)
 *   - handler: your logic (receives context, returns string or SkillResult)
 */

import type { SkillDefinition } from '@agent-relay/server';

export const echoSkill: SkillDefinition = {
  id: 'echo',
  name: 'Echo',
  description: 'Echoes back whatever you send. A starting point for your own skills.',
  tags: ['echo', 'test', 'hello'],
  examples: ['Hello!', 'Test message'],

  handler: async (ctx) => {
    // ctx.text — the user's message text
    // ctx.parts — raw message parts (text, data, files)
    // ctx.progress('status') — emit progress updates

    return {
      text: `🔄 Echo: ${ctx.text}`,
      data: {
        received: ctx.text,
        timestamp: new Date().toISOString(),
        agent: 'my-agent',
      },
    };
  },
};
