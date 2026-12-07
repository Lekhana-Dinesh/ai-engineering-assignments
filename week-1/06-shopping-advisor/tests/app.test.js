import assert from 'node:assert/strict';
import { once } from 'node:events';
import { after, before, test } from 'node:test';
import { BaseChatModel } from '@langchain/core/language_models/chat_models';
import { AIMessage, ToolMessage } from '@langchain/core/messages';
import { TavilySearch } from '@langchain/tavily';
import { createApp, createCourseAgent } from '../src/app.js';
import { searchProduct, filterProducts, checkStock, checkBundlePrice, tools } from '../src/tools.js';

const examples = [
  ["macbook-price",{"prompt":"What is the price of the MacBook Air?"}],
  ["laptops-at-or-below-budget",{"prompt":"Which store laptops cost INR 60,000 or less?"}],
  ["dell-stock",{"prompt":"Is the Dell Inspiron available?"}],
  ["available-16gb",{"prompt":"Recommend an in-stock 16GB laptop within INR 60,000."}],
  ["asus-online-comparison",{"prompt":"Compare your ASUS Vivobook with current online prices in India."}],
  ["laptop-with-accessories",{"prompt":"Recommend an in-stock laptop, mouse, and keyboard for a combined maximum of INR 60,000."}],
  ["operating-system",{"prompt":"What is an operating system?"}]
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
    const reply = this.replies.shift();
    const message = typeof reply === 'function' ? reply(messages) : reply;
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


const source = 'https://example.com/ASUS_(15)?sort=price&region=in';
function fakeSearch({ failure = false } = {}) {
  return new TavilySearch({
    apiWrapper: {
      async rawResults() {
        if (failure) throw new Error('internal search error details');
        return { results: [
          { url: source, title: 'ASUS Vivobook price', content: 'Fixture snippet' },
          { url: 'https://example.com/uncited', title: 'Uncited result', content: 'Other snippet' }
        ] };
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
  url = 'http://127.0.0.1:' + server.address().port + '/shopping/chat';
  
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
    [['search_product', { productName: 'MacBook Air' }]],
    'INR 90,000.'
  ],
  [
    [['filter_products', { category: 'laptop', maxPrice: 60000 }]],
    'Lenovo, ASUS, and out-of-stock Dell.'
  ],
  [
    [['check_stock', { productName: 'Dell Inspiron' }]],
    'Out of stock.'
  ],
  [
    [['filter_products', { category: 'laptop', maxPrice: 60000, minRamGB: 16 }]],
    'ASUS Vivobook in stock.'
  ],
  [
    [
      ['search_product', { productName: 'ASUS Vivobook' }],
      ['tavily_search', { query: 'ASUS Vivobook online price India' }]
    ],
    'External variant could differ.'
  ],
  [
    [
      ['filter_products', { category: 'laptop', maxPrice: 60000 }],
      ['filter_products', { category: 'accessories', maxPrice: 60000 }],
      ['check_bundle_price', { productNames: ['ASUS Vivobook', 'Logitech Mouse', 'Mechanical Keyboard'], maxPrice: 60000 }]
    ],
    'Bundle total INR 60,000.'
  ],
  [[], 'An operating system manages hardware and runs applications.']
];

for (const [index, [toolCalls, text]] of plans.entries()) {
  const [name, input] = examples[index];
  test('scripted agent scenario: ' + name, async () => {
    const usesSearch = toolCalls.some(([tool]) => tool === 'tavily_search');
    const reply = usesSearch ? (messages) => {
      const evidence = messages.find((message) => message.name === 'tavily_search' && message.type === 'tool');
      assert.ok(!evidence.text.includes(source));
      return new AIMessage(text + ' ' + JSON.parse(evidence.text)[0].citation);
    } : new AIMessage(text);
    const model = new ScriptedModel(toolCalls.length
      ? [requestTools(toolCalls), reply]
      : [reply]);
    activeClient = createCourseAgent(model, fakeSearch());
    const expected = usesSearch ? text + ' [1]\n\nSources\n[1] ' + source : text;
    assert.deepEqual(await postRaw(JSON.stringify(input)), { status: 200, body: { response: expected } });
    assert.deepEqual(model.toolNames, ["search_product","filter_products","check_stock","check_bundle_price","tavily_search"]);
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

test('rejects invented links, unknown source IDs and uncited search replies', async () => {
  for (const text of ['https://example.com/not-retrieved', 'INR 46,000 [[source:invented]]', 'INR 46,000']) {
    const model = new ScriptedModel([
      requestTools([['tavily_search', { query: 'ASUS Vivobook price' }]]),
      new AIMessage(text)
    ]);
    activeClient = createCourseAgent(model, fakeSearch());
    assert.deepEqual(await postRaw(JSON.stringify(examples[4][1])), {
      status: 502, body: { error: 'Could not verify the source links. Please try again.' }
    });
  }
});

test('finds products, applies inclusive limits and handles RAM and stock', () => {
  assert.equal(searchProduct('  MACBOOK   air ').price, 90000);
  assert.equal(searchProduct('unknown'), undefined);
  assert.equal(checkStock('unknown'), undefined);
  assert.deepEqual(checkStock('Dell Inspiron'), { name: 'Dell Inspiron', stock: 0, available: false });
  assert.deepEqual(filterProducts({ category: 'Laptop', maxPrice: 60000 }).map(({ name }) => name),
    ['Lenovo IdeaPad', 'ASUS Vivobook', 'Dell Inspiron']);
  assert.equal(filterProducts({ category: 'accessories' }).length, 2);
  assert.deepEqual(filterProducts({ category: 'accessories', minRamGB: 1 }), []);
  assert.deepEqual(filterProducts({ category: 'laptop', minRamGB: 32 }), []);
  assert.deepEqual(filterProducts({ category: 'laptop', minRamGB: 16, maxPrice: 60000 })
    .filter(({ stock }) => stock > 0).map(({ name }) => name), ['ASUS Vivobook']);
});

test('calculates exact bundle totals and validates stock and arguments', async () => {
  const products = ['ASUS Vivobook', 'Logitech Mouse', 'Mechanical Keyboard'];
  const result = checkBundlePrice(products, 60000);
  assert.equal(result.total, 60000);
  assert.equal(result.withinBudget, true);
  assert.equal(result.allInStock, true);
  assert.equal(checkBundlePrice(products, 59999).withinBudget, false);
  assert.equal(checkBundlePrice(['Dell Inspiron', 'Logitech Mouse'], 70000).allInStock, false);
  assert.match(checkBundlePrice(['unknown', 'Logitech Mouse'], 70000), /not found/);
  assert.match(checkBundlePrice(['Logitech Mouse', 'Logitech Mouse'], 70000), /only once/);
  const [lookup, filter, stock, bundle] = tools;
  assert.match(await lookup.invoke({ productName: 'unknown' }), /not found/);
  assert.equal((await filter.invoke({ category: 'laptop', maxPrice: 60000 })).length, 3);
  assert.equal((await stock.invoke({ productName: 'Dell Inspiron' })).available, false);
  assert.equal((await bundle.invoke({ productNames: products, maxPrice: 60000 })).total, 60000);
  await assert.rejects(lookup.invoke({ productName: 10 }));
  await assert.rejects(filter.invoke({ category: 'laptop', maxPrice: -1 }));
  await assert.rejects(filter.invoke({ category: 'laptop', minRamGB: 1.5 }));
  await assert.rejects(stock.invoke({}));
  await assert.rejects(bundle.invoke({ productNames: ['ASUS Vivobook'], maxPrice: 60000 }));
});
