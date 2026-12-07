import assert from 'node:assert/strict';
import { once } from 'node:events';
import { after, before, test } from 'node:test';
import { BaseChatModel } from '@langchain/core/language_models/chat_models';
import { AIMessage, ToolMessage } from '@langchain/core/messages';
import { TavilySearch } from '@langchain/tavily';
import { createApp, createCourseAgent } from '../src/app.js';

const examples = [
  ["frontend-react",{"targetRole":"Frontend Developer","currentSkills":["React","JavaScript"],"experienceLevel":"Fresher","location":"India"}],
  ["backend-node",{"targetRole":"Backend Developer","currentSkills":["JavaScript","Node.js","Express","MongoDB"],"experienceLevel":"Fresher","location":"India"}],
  ["ai-engineer-beginner",{"targetRole":"AI Engineer","currentSkills":[],"experienceLevel":"Fresher","location":"India"}],
  ["different-location",{"targetRole":"Backend Developer","currentSkills":["Node.js"],"experienceLevel":"Fresher","location":"Singapore"}],
  ["search-failure",{"targetRole":"Frontend Developer","currentSkills":["React","JavaScript"],"experienceLevel":"Fresher","location":"India"}],
  ["missing-role",{"currentSkills":["React"],"experienceLevel":"Fresher","location":"India"}]
];

let server;
let url;
let calls = [];
let activeClient;

class ScriptedModel extends BaseChatModel {
  constructor(replies) {
    super({});
    this.replies = replies;
    this.history = [];
  }

  _llmType() {
    return 'coursework-test';
  }

  bindTools(tools) {
    this.toolNames = tools.map((tool) => tool.name);
    return this;
  }

  async _generate(messages) {
    this.history.push(messages);
    const message = this.replies.shift();
    assert.ok(message, 'Unexpected model call');
    return { generations: [{ message, text: message.text }] };
  }
}

function requestTools(calls) {
  return new AIMessage({
    content: '',
    tool_calls: calls.map(([name, args], index) => ({ name, args, id: 'call-' + index }))
  });
}


const source = 'https://example.com/test-result';
function fakeSearch({ failure = false } = {}) {
  return new TavilySearch({
    apiWrapper: {
      async rawResults() {
        if (failure) throw new Error('internal search error details');
        return { results: [{ url: source, title: 'Example', content: 'Fixture snippet' }] };
      }
    }
  });
}

before(async () => {
  server = createApp({
    invoke(input, config) {
      calls.push(input);
      return activeClient.invoke(input, config);
    }
  }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  url = 'http://127.0.0.1:' + server.address().port + '/career/analyze';
  
});

after(() => {
  if (server) return new Promise((resolve) => server.close(resolve));
});

async function postRaw(body) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body
  });
  return { status: response.status, body: await response.json() };
}

const plans = [
  [
    [['tavily_search', { query: 'Frontend Developer React fresher requirements India' }]],
    'Research example'
  ],
  [
    [['tavily_search', { query: 'Backend Developer Node.js fresher requirements India' }]],
    'Research example'
  ],
  [
    [['tavily_search', { query: 'Entry-level AI Engineer requirements India' }]],
    'Research example'
  ],
  [
    [['tavily_search', { query: 'Backend Developer fresher requirements Singapore' }]],
    'Research example'
  ]
];

for (const [index, [toolCalls, text]] of plans.entries()) {
  const [name, input] = examples[index];
  test('scripted agent scenario: ' + name, async () => {
    const reply = text + (toolCalls.some(([tool]) => tool === 'tavily_search') ? '\n' + source : '');
    const model = new ScriptedModel(toolCalls.length
      ? [requestTools(toolCalls), new AIMessage(reply)]
      : [new AIMessage(reply)]);
    activeClient = createCourseAgent(model, fakeSearch());
    assert.deepEqual(await postRaw(JSON.stringify(input)), { status: 200, body: { response: reply } });
    assert.deepEqual(model.toolNames, ["tavily_search"]);
    assert.equal(model.history[0][0].type, 'system');
    const data = model.history[0].find((message) => message.type === 'human').text;
    assert.deepEqual(JSON.parse(data), input);
    const results = model.history.at(-1).filter((message) => ToolMessage.isInstance(message));
    assert.deepEqual(results.map((message) => message.name).sort(), toolCalls.map(([tool]) => tool).sort());
    assert.ok(results.every((message) => message.status === 'success' && message.text.length));
  });
}

test('invalid fields and malformed JSON never reach the model', async () => {
  calls = [];
  const valid = examples[0][1];
  for (const field of ['targetRole', 'experienceLevel', 'location']) {
    for (const value of [undefined, null, 42, {}, ' \n ']) {
      assert.equal((await postRaw(JSON.stringify({ ...valid, [field]: value }))).status, 400);
    }
  }
  for (const value of [undefined, null, 'React', ['React', 42], [' '] ]) {
    assert.equal((await postRaw(JSON.stringify({ ...valid, currentSkills: value }))).status, 400);
  }
  assert.equal((await postRaw('{"broken":')).status, 400);
  assert.equal(calls.length, 0);
});

test('provider failure and empty model text return generic 502 errors', async () => {
  activeClient = { async invoke() { throw new Error('private provider details'); } };
  const failed = await postRaw(JSON.stringify(examples[0][1]));
  assert.equal(failed.status, 502);
  assert.doesNotMatch(failed.body.error, /private provider details/);
  activeClient = { async invoke() { return { messages: [new AIMessage('   ')] }; } };
  assert.equal((await postRaw(JSON.stringify(examples[0][1]))).status, 502);
});

test('search provider failure returns a clear 502 with no invented evidence', async () => {
  const model = new ScriptedModel([
    requestTools([['tavily_search', { query: 'Frontend Developer India' }]]),
    new AIMessage('No market evidence available.')
  ]);
  activeClient = createCourseAgent(model, fakeSearch({ failure: true }));
  assert.deepEqual(await postRaw(JSON.stringify(examples[4][1])), {
    status: 502, body: { error: 'Could not obtain career research sources. Please try again.' }
  });
  assert.ok(model.history.at(-1).some((message) => ToolMessage.isInstance(message)));
});

test('missing role returns HTTP 400 without search', async () => {
  calls = [];
  assert.equal((await postRaw(JSON.stringify(examples[5][1]))).status, 400);
  assert.equal(calls.length, 0);
});

test('rejects a fabricated citation even if search ran', async () => {
  const model = new ScriptedModel([
    requestTools([['tavily_search', { query: 'Product or career research' }]]),
    new AIMessage('https://example.com/not-retrieved')
  ]);
  activeClient = createCourseAgent(model, fakeSearch());
  assert.deepEqual(await postRaw(JSON.stringify(examples[0][1])), {
    status: 502, body: { error: 'Could not verify the source links. Please try again.' }
  });
});
