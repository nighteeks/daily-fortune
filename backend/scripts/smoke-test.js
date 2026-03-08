const net = require('net');

const today = new Date();

const pad2 = (value) => String(value).padStart(2, '0');

const formatDate = (date) =>
  `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;

const getYesterday = (date = new Date()) => {
  const next = new Date(date);
  next.setDate(next.getDate() - 1);
  return next;
};

const getMonthKey = (date = new Date()) =>
  `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`;

const allocatePort = async () =>
  new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : null;
      server.close((closeError) => {
        if (closeError) return reject(closeError);
        if (!port) return reject(new Error('Failed to allocate test port'));
        return resolve(port);
      });
    });
  });

const fail = (message, details) => {
  const error = new Error(message);
  error.details = details;
  throw error;
};

const assert = (condition, message, details) => {
  if (!condition) {
    fail(message, details);
  }
};

const safeJsonParse = (text) => {
  try {
    return JSON.parse(text);
  } catch (error) {
    return null;
  }
};

const run = async () => {
  const testPort = await allocatePort();
  const baseUrl = `http://127.0.0.1:${testPort}`;

  process.env.PORT = String(testPort);
  process.env.PUBLIC_BASE_URL = baseUrl;
  process.env.REDIS_URL = '';
  process.env.OSS_REGION = '';
  process.env.OSS_BUCKET = '';
  process.env.OSS_ACCESS_KEY_ID = '';
  process.env.OSS_ACCESS_KEY_SECRET = '';
  process.env.OSS_ENDPOINT = '';
  process.env.OSS_CUSTOM_DOMAIN = '';
  process.env.OSS_STS_TOKEN = '';

  const app = require('../src/app');
  const db = require('../config/db');

  const server = await new Promise((resolve, reject) => {
    const instance = app.listen(testPort, () => resolve(instance));
    instance.once('error', reject);
  });

  let failure = null;
  let token = '';
  let userId = 0;
  let systemId = 1;
  let signId = 0;

  const request = async (method, path, options = {}) => {
    const headers = Object.assign({}, options.headers || {});
    if (options.token) {
      headers.Authorization = `Bearer ${options.token}`;
    }
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined
    });

    const text = await response.text();
    const json = safeJsonParse(text);
    return {
      status: response.status,
      text,
      json
    };
  };

  const expectOk = async (label, method, path, options = {}) => {
    const res = await request(method, path, options);
    assert(res.status >= 200 && res.status < 300, `${label}: HTTP ${res.status}`, res.text);
    assert(res.json && typeof res.json === 'object', `${label}: response is not JSON`, res.text);
    assert(res.json.code === 0, `${label}: business code != 0`, res.json);
    process.stdout.write(`[PASS] ${label}\n`);
    return res.json.data;
  };

  try {
    await expectOk('health', 'GET', '/health');

    const systems = await expectOk('list sign systems', 'GET', '/api/sign-systems');
    const systemItems = Array.isArray(systems)
      ? systems
      : Array.isArray(systems.items)
        ? systems.items
        : [];
    assert(systemItems.length > 0, 'sign systems is empty', systems);
    systemId = Number(systemItems[0].id || 1);

    const loginData = await expectOk('login', 'POST', '/api/login', {
      body: {
        device_id: `smoke-${Date.now()}`,
        nickname: 'smoke-user'
      }
    });
    token = String(loginData.token || '');
    userId = Number(loginData.user && loginData.user.id);
    assert(token, 'login token missing', loginData);
    assert(Number.isInteger(userId) && userId > 0, 'login user id invalid', loginData);

    const balance1 = await expectOk('points balance', 'GET', '/api/points', { token });
    assert(
      Number.isInteger(Number(balance1.fortune_points)),
      'points balance missing fortune_points',
      balance1
    );

    const drawDaily1 = await expectOk('draw daily first', 'POST', '/api/draw', {
      token,
      body: {
        system_id: systemId
      }
    });
    signId = Number(drawDaily1.sign && (drawDaily1.sign.sign_id || drawDaily1.sign.id));
    assert(Number.isInteger(signId) && signId > 0, 'daily draw sign id invalid', drawDaily1);

    const drawDaily2 = await expectOk('draw daily repeat', 'POST', '/api/draw', {
      token,
      body: {
        system_id: systemId
      }
    });
    assert(drawDaily2.is_new === false, 'repeat daily draw should not be new', drawDaily2);

    const drawPaid = await expectOk('draw paid', 'POST', '/api/draw/paid', {
      token,
      body: {
        system_id: systemId
      }
    });
    const paidSignId = Number(drawPaid.sign && (drawPaid.sign.sign_id || drawPaid.sign.id));
    if (Number.isInteger(paidSignId) && paidSignId > 0) {
      signId = paidSignId;
    }

    const recharge = await expectOk('points recharge 6', 'POST', '/api/points/recharge', {
      token,
      body: {
        price: 6
      }
    });
    assert(Number(recharge.paid_amount) === 6, 'recharge paid_amount mismatch', recharge);

    const resignDate = formatDate(getYesterday(today));
    const drawResign = await expectOk('draw resign yesterday', 'POST', '/api/draw/resign', {
      token,
      body: {
        system_id: systemId,
        date: resignDate
      }
    });
    const resignSignId = Number(drawResign.sign && (drawResign.sign.sign_id || drawResign.sign.id));
    if (Number.isInteger(resignSignId) && resignSignId > 0) {
      signId = resignSignId;
    }

    const calendar = await expectOk('calendar current month', 'GET', `/api/calendar?month=${getMonthKey()}`, {
      token
    });
    assert(Array.isArray(calendar), 'calendar should be array', calendar);
    assert(
      calendar.some((item) => item && item.date === resignDate),
      'calendar missing resign date record',
      calendar
    );

    const collection = await expectOk('collection', 'GET', `/api/collection?system_id=${systemId}`, {
      token
    });
    assert(Array.isArray(collection.items), 'collection items should be array', collection);
    assert(Number(collection.obtained_count) >= 1, 'collection obtained_count should be >= 1', collection);

    const ai1 = await expectOk('ai explain first', 'POST', '/api/ai/explain', {
      token,
      body: {
        sign_id: signId,
        type: '综合'
      }
    });
    assert(typeof ai1.content === 'string' && ai1.content.length > 0, 'ai explain content empty', ai1);

    const ai2 = await expectOk('ai explain second cache', 'POST', '/api/ai/explain', {
      token,
      body: {
        sign_id: signId,
        type: '综合'
      }
    });
    assert(ai2.cached === true, 'second ai explain should be cached', ai2);

    const shareCard = await expectOk('share card', 'GET', `/api/share/card?sign_id=${signId}`, {
      token
    });
    assert(
      typeof shareCard.card_url === 'string' && shareCard.card_url.startsWith(baseUrl),
      'share card url should use local base URL',
      shareCard
    );

    const shareImageRes = await request('GET', new URL(shareCard.card_url).pathname);
    assert(shareImageRes.status === 200, 'share card image HTTP status not 200', shareImageRes.text);

    const share1 = await expectOk('share sign success first', 'POST', '/api/share/sign', {
      token,
      body: {
        sign_id: signId,
        channel: 'wechat',
        status: 'success'
      }
    });
    assert(share1.reward && share1.reward.rewarded === true, 'first share should reward', share1);

    const share2 = await expectOk('share sign success second', 'POST', '/api/share/sign', {
      token,
      body: {
        sign_id: signId,
        channel: 'wechat',
        status: 'success'
      }
    });
    assert(share2.reward && share2.reward.rewarded === false, 'second share should not reward', share2);

    const logs = await expectOk('points logs', 'GET', '/api/points/logs?limit=20', { token });
    assert(Array.isArray(logs.items), 'points logs items should be array', logs);
    assert(
      logs.items.some((item) => item && item.type === 'login'),
      'points logs should contain login reward',
      logs
    );
    assert(
      logs.items.some((item) => item && item.type === 'share'),
      'points logs should contain share reward',
      logs
    );

    const profile = await expectOk('user profile', 'GET', '/api/users/profile', { token });
    assert(Number(profile.id) === userId, 'profile user id mismatch', profile);

    await expectOk('fortune today', 'GET', '/api/fortune/today', { token });

    const signById = await expectOk('sign by id', 'GET', `/api/sign/${signId}`);
    assert(Number(signById.sign_id || signById.id) === signId, 'sign by id mismatch', signById);

    const signsBySystem = await expectOk(
      'sign-systems signs list',
      'GET',
      `/api/sign-systems/${systemId}/signs`
    );
    const signItems = Array.isArray(signsBySystem)
      ? signsBySystem
      : Array.isArray(signsBySystem.items)
        ? signsBySystem.items
        : [];
    assert(signItems.length > 0, 'sign list by system empty', signsBySystem);

    await expectOk('event track', 'POST', '/api/event', {
      token,
      body: {
        event_name: 'smoke_test_event',
        event_data: {
          scenario: 'smoke'
        }
      }
    });
  } catch (error) {
    failure = error;
    process.stderr.write(`[FAIL] ${error.message}\n`);
    if (error.details !== undefined) {
      process.stderr.write(`${JSON.stringify(error.details, null, 2)}\n`);
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));

    try {
      await db.end();
    } catch (dbError) {
      // noop
    }
  }

  if (failure) {
    throw failure;
  }

  process.stdout.write('[PASS] smoke test completed\n');
};

run().catch((error) => {
  process.stderr.write(`[FAIL] unexpected error: ${error.message}\n`);
  process.exitCode = 1;
});
