import assert from 'node:assert/strict';
import { once } from 'node:events';
import { after, before, test } from 'node:test';
import { BaseChatModel } from '@langchain/core/language_models/chat_models';
import { AIMessage, ToolMessage } from '@langchain/core/messages';
import { createApp, createCourseAgent } from '../src/app.js';
import { totalExpenses, expenseBreakdown, categoryExpenses, budgetStatus, tools } from '../src/tools.js';

const examples = [
  ["total-spent",{"prompt":"How much have I spent?"}],
  ["food-spending",{"prompt":"How much did I spend on food?"}],
  ["highest-category",{"prompt":"Which category is highest?"}],
  ["remaining-budget",{"prompt":"How much budget remains?"}],
  ["proposed-spending",{"prompt":"Can I spend another INR 8,000?"}],
  ["reduce-expenses",{"prompt":"How can I reduce expenses?"}],
  ["unknown-rent",{"prompt":"How much did I spend on rent?"}],
  ["combined spending and budget",{"prompt":"Which category is highest and how much budget remains?"}]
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
  url = 'http://127.0.0.1:' + server.address().port + '/expenses/chat';
  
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
    [['get_total_expenses', {}]],
    'Total INR 13,500.'
  ],
  [
    [['get_category_expenses', { category: 'food' }]],
    'Food INR 2,200.'
  ],
  [
    [['get_expense_breakdown', {}]],
    'Shopping is highest.'
  ],
  [
    [['get_budget_status', {}]],
    'INR 6,500 remains.'
  ],
  [
    [['get_budget_status', { proposedAmount: 8000 }]],
    'You would exceed the budget by INR 1,500.'
  ],
  [
    [['get_expense_breakdown', {}]],
    'Reduce discretionary shopping.'
  ],
  [
    [['get_category_expenses', { category: 'rent' }]],
    'Rent is not recorded.'
  ],
  [
    [
      ['get_expense_breakdown', {}],
      ['get_budget_status', {}]
    ],
    'Shopping is highest and INR 6,500 remains.'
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
    assert.deepEqual(model.toolNames, ["get_total_expenses","get_category_expenses","get_expense_breakdown","get_budget_status"]);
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

test('calculates the reference totals, unknown categories and empty data', () => {
  assert.deepEqual(expenseBreakdown(), { food: 2200, travel: 1800, shopping: 5500, entertainment: 2200, utilities: 1800 });
  assert.equal(totalExpenses(), 13500);
  assert.equal(totalExpenses([]), 0);
  assert.deepEqual(expenseBreakdown([]), {});
  assert.equal(categoryExpenses('  FOOD '), 2200);
  assert.equal(categoryExpenses('rent'), undefined);
  assert.deepEqual(budgetStatus(), { budget: 20000, total: 13500, remaining: 6500 });
  assert.equal(budgetStatus(8000).overBudgetBy, 1500);
  assert.equal(budgetStatus(6500).overBudgetBy, 0);
});

test('runs each expense tool with its registered schema', async () => {
  const [total, category, breakdown, budget] = tools;
  assert.deepEqual(await total.invoke({}), { total: 13500 });
  assert.deepEqual(await category.invoke({ category: 'food' }), { category: 'food', total: 2200 });
  assert.match(await category.invoke({ category: 'rent' }), /No expenses/);
  assert.equal((await breakdown.invoke({})).shopping, 5500);
  assert.equal((await budget.invoke({})).remaining, 6500);
  assert.equal((await budget.invoke({ proposedAmount: 8000 })).overBudgetBy, 1500);
  await assert.rejects(category.invoke({ category: 42 }));
  await assert.rejects(budget.invoke({ proposedAmount: -1 }));
});
