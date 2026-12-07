import assert from 'node:assert/strict';
import { once } from 'node:events';
import { after, before, test } from 'node:test';
import { BaseChatModel } from '@langchain/core/language_models/chat_models';
import { AIMessage, ToolMessage } from '@langchain/core/messages';
import { createApp, createCourseAgent } from '../src/app.js';
import { lookupUniversityInformation, universityTool } from '../src/tools.js';

const examples = [
  ["library-at-9pm",{"prompt":"Can I enter the library at 9 PM?"}],
  ["fee-deadline",{"prompt":"When must I pay fees?"}],
  ["attendance",{"prompt":"Is 70% attendance enough?"}],
  ["exams-and-fees",{"prompt":"When are exams and fees due?"}],
  ["unknown-hostel-wifi",{"prompt":"What is the hostel Wi-Fi password?"}],
  ["scholarship-eligibility",{"prompt":"Am I guaranteed a scholarship with 9.2 CGPA?"}]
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


before(async () => {
  server = createApp({
    invoke(input, config) {
      calls.push(input);
      return activeClient.invoke(input, config);
    }
  }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  url = 'http://127.0.0.1:' + server.address().port + '/helpdesk/chat';
  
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
    [['get_university_information', { topic: 'library' }]],
    'Open at 9 PM.'
  ],
  [
    [['get_university_information', { topic: 'fees' }]],
    'Fees are due December 5.'
  ],
  [
    [['get_university_information', { topic: 'attendance' }]],
    '70% is below the 75% minimum.'
  ],
  [
    [
      ['get_university_information', { topic: 'examination' }],
      ['get_university_information', { topic: 'fees' }]
    ],
    'Exams begin December 15 and fees are due December 5.'
  ],
  [
    [['get_university_information', { topic: 'hostel Wi-Fi' }]],
    'The information is unavailable.'
  ],
  [
    [['get_university_information', { topic: 'scholarship' }]],
    'You are eligible to apply, with no guarantee.'
  ]
];

for (const [index, [toolCalls, text]] of plans.entries()) {
  const [name, input] = examples[index];
  test('scripted agent scenario: ' + name, async () => {
    const reply = text;
    const model = new ScriptedModel(toolCalls.length
      ? [requestTools(toolCalls), new AIMessage(reply)]
      : [new AIMessage(reply)]);
    activeClient = createCourseAgent(model);
    assert.deepEqual(await postRaw(JSON.stringify(input)), { status: 200, body: { response: reply } });
    assert.deepEqual(model.toolNames, ["get_university_information"]);
    assert.equal(model.history[0][0].type, 'system');
    const data = model.history[0].find((message) => message.type === 'human').text;
    assert.equal(data, input.prompt);
    const results = model.history.at(-1).filter((message) => ToolMessage.isInstance(message));
    assert.deepEqual(results.map((message) => message.name).sort(), toolCalls.map(([tool]) => tool).sort());
    assert.ok(results.every((message) => message.status === 'success' && message.text.length));
  });
}

test('invalid fields and malformed JSON never reach the model', async () => {
  calls = [];
  for (const value of [undefined, null, 42, {}, [], '', ' \n ']) {
    assert.equal((await postRaw(JSON.stringify({ prompt: value }))).status, 400);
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

test('normalizes the lookup and preserves all six faculty policies', () => {
  assert.match(lookupUniversityInformation('  LIBRARY '), /8 AM to 10 PM/);
  assert.match(lookupUniversityInformation('fees'), /December 5/);
  assert.match(lookupUniversityInformation('examination'), /December 15/);
  assert.match(lookupUniversityInformation('attendance'), /75%/);
  assert.match(lookupUniversityInformation('assignments'), /10% per day/);
  assert.match(lookupUniversityInformation('scholarship'), /above 9 are eligible to apply/);
  assert.equal(lookupUniversityInformation('hostel Wi-Fi'), undefined);
});

test('lookup tool returns evidence or a not-found result and validates arguments', async () => {
  assert.match(await universityTool.invoke({ topic: '  Fees  ' }), /December 5/);
  assert.match(await universityTool.invoke({ topic: 'unknown' }), /No information/);
  await assert.rejects(universityTool.invoke({ topic: 42 }));
  await assert.rejects(universityTool.invoke({ topic: ' ' }));
});
