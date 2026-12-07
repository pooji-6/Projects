const assert = require('node:assert/strict');
const http = require('node:http');
const { test } = require('node:test');

process.env.GEMINI_API_KEY = 'test-key';
process.env.GEMINI_MODEL = 'gemini-4-hydrogen';
process.env.GEMINI_FALLBACK_MODEL = 'gemini-3.8-flash';
const app = require('./server');

function postJson(port, path, body) {
  return new Promise((resolve, reject) => {
    const request = http.request({
      host: '127.0.0.1',
      port,
      path,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    }, (response) => {
      let responseBody = '';
      response.setEncoding('utf8');
      response.on('data', (chunk) => { responseBody += chunk; });
      response.on('end', () => resolve({
        status: response.statusCode,
        body: JSON.parse(responseBody),
      }));
    });
    request.on('error', reject);
    request.end(JSON.stringify(body));
  });
}

test('validates input and returns structured Gemini crop advice', async (context) => {
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  context.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  }));

  const originalFetch = global.fetch;
  const expectedAdvice = {
    summary: 'Plan field work around local conditions.',
    stages: [{
      stage: 'Land preparation',
      equipment: 'Tractor',
      purpose: 'Prepare the seedbed.',
      priority: 'Essential',
    }],
    seasonalNotes: ['Check local sowing guidance.'],
  };
  let upstreamRequest;
  global.fetch = async (url, options) => {
    upstreamRequest = { url, options };
    return new Response(JSON.stringify({
      steps: [{
        type: 'model_output',
        content: [{ type: 'text', text: JSON.stringify(expectedAdvice) }],
      }],
    }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  context.after(() => { global.fetch = originalFetch; });

  const address = server.address();
  const invalid = await postJson(address.port, '/api/crop-advice', { location: 'Nashik' });
  assert.equal(invalid.status, 400);
  assert.equal(upstreamRequest, undefined);

  const result = await postJson(address.port, '/api/crop-advice', {
    crop: 'Wheat',
    location: 'Nashik, Maharashtra',
    soilType: 'Black soil',
    season: 'Rabi',
  });
  assert.equal(result.status, 200);
  assert.deepEqual(result.body, { ...expectedAdvice, crop: 'Wheat' });
  assert.equal(upstreamRequest.url, 'https://generativelanguage.googleapis.com/v1beta/interactions');
  assert.equal(upstreamRequest.options.headers['x-goog-api-key'], 'test-key');
});

test('retries with the fallback model when Gemini reports high demand', async (context) => {
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  context.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  }));

  const originalFetch = global.fetch;
  const expectedAdvice = {
    summary: 'Plan field work around local conditions.',
    stages: [{
      stage: 'Land preparation',
      equipment: 'Tractor',
      purpose: 'Prepare the seedbed.',
      priority: 'Essential',
    }],
    seasonalNotes: ['Check local sowing guidance.'],
  };
  const requestedModels = [];
  global.fetch = async (url, options) => {
    const model = JSON.parse(options.body).model;
    requestedModels.push(model);
    if (model === 'gemini-4-hydrogen') {
      return new Response(JSON.stringify({ error: { message: 'Model is experiencing high demand.' } }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return new Response(JSON.stringify({
      steps: [{
        type: 'model_output',
        content: [{ type: 'text', text: JSON.stringify(expectedAdvice) }],
      }],
    }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  context.after(() => { global.fetch = originalFetch; });

  const result = await postJson(server.address().port, '/api/crop-advice', {
    crop: 'Wheat',
    location: 'Nashik, Maharashtra',
  });
  assert.equal(result.status, 200);
  assert.deepEqual(requestedModels, ['gemini-4-hydrogen', 'gemini-3.8-flash']);
  assert.deepEqual(result.body, { ...expectedAdvice, crop: 'Wheat' });
});
