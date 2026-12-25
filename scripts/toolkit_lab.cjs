// Run from the isolated source archive. Dependencies live outside the application.
const { chromium } = require('playwright-core');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { createInterface } = require('node:readline');
const { writeFileSync } = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const [python, output] = process.argv.slice(2);
const pages = {
  '/': '#tool-library', '/tools/json-formatter': '#formatBtn',
  '/tools/text-dedup': '#dedupBtn', '/tools/image-compress': '#dropzone',
  '/tools/invoice-printer': '#ipUploadZone'
};

function observe() {
  window.sample = { cls: 0, lcp: 0, long: 0 };
  for (const type of ['layout-shift', 'largest-contentful-paint', 'longtask']) {
    new PerformanceObserver(list => {
      for (const e of list.getEntries()) {
        if (type === 'layout-shift' && !e.hadRecentInput) sample.cls += e.value;
        if (type === 'largest-contentful-paint') sample.lcp = e.startTime;
        if (type === 'longtask') sample.long += e.duration;
      }
    }).observe({ type, buffered: true });
  }
  addEventListener('DOMContentLoaded', () => requestAnimationFrame(() => {
    sample.ready = performance.now();
  }));
}

async function measure(page, url, selector) {
  const response = await page.goto(url);
  assert.equal(response.status(), 200);
  await page.waitForFunction(() => window.sample.ready > 0);
  await page.waitForTimeout(100);
  return page.evaluate(selector => {
    const el = document.querySelector(selector);
    if (!el?.getClientRects().length || el.disabled) throw Error(selector);
    const nav = performance.getEntriesByType('navigation')[0];
    const resources = performance.getEntriesByType('resource');
    const js = resources.filter(e => e.initiatorType === 'script');
    return { ...sample, ttfb: nav.responseStart, html: nav.decodedBodySize,
      js: js.reduce((n, e) => n + e.decodedBodySize, 0),
      bytes: nav.transferSize + resources.reduce((n, e) => n + e.transferSize, 0) };
  }, selector);
}

async function task(page) {
  await page.fill('#jsonInput', JSON.stringify(Array.from({length: 500}, (_, id) => ({id}))));
  await page.evaluate(() => {
    document.querySelector('#formatBtn').addEventListener('click', () => {
      sample.click = performance.now();
      function check() {
        const output = document.querySelector('#jsonOutput').value;
        if (!sample.feedback && (output || document.querySelector('[aria-busy=true]'))) {
          sample.feedback = performance.now() - sample.click;
        }
        if (!output) return requestAnimationFrame(check);
        sample.task = performance.now() - sample.click;
      }
      requestAnimationFrame(check);
    }, {once:true});
  });
  await page.click('#formatBtn');
  await page.waitForFunction(() => sample.task > 0);
  return page.evaluate(() => {
    if (JSON.parse(document.querySelector('#jsonOutput').value).length !== 500) throw Error('JSON');
    const api = performance.getEntriesByType('resource').find(e => e.name.endsWith('/process'));
    return {task:sample.task, feedback:sample.feedback, api:api.duration};
  });
}

async function run(browser, base, width, weak, rows) {
  const context = await browser.newContext({ viewport:{width, height: width === 390 ? 844 : 900},
    colorScheme:width === 390 ? 'dark' : 'light' });
  await context.addInitScript(observe);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  if (weak) await cdp.send('Network.emulateNetworkConditions', {
    offline:false, latency:150, downloadThroughput:200000, uploadThroughput:93750
  });
  for (const [route, selector] of Object.entries(pages)) {
    const json = route === '/tools/json-formatter';
    if (weak && !json) continue;
    for (let i = 0; i < 10; i++) {
      for (const cold of [true,false]) {
        if (cold) await cdp.send('Network.clearBrowserCache');
        await page.goto('about:blank');
        const row = await measure(page, base + route, selector);
        if (json) Object.assign(row, await task(page));
        rows.push({ width, weak, route, cold, i, ...row });
      }
    }
  }
  assert.deepEqual(errors, []);
  await context.close();
}

// One explicit action per navigation. Generate the file in memory, without a fixture path.
async function largeSample(browser, base, rows) {
  const context = await browser.newContext({viewport:{width:1440,height:900}});
  const page = await context.newPage();
  await page.addInitScript(() => {
    window.first = null;
    new PerformanceObserver(list => {
      window.first = list.getEntries()[0]?.duration;
    }).observe({type:'first-input', buffered:true});
  });
  const data = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 3000;
    canvas.height = 2000;
    const g = canvas.getContext('2d');
    const pic = g.createImageData(3000, 2000);
    let x = 5;
    for (let i=0; i<pic.data.length; i++) {
      x = (Math.imul(1664525, x) + 1013904223) >>> 0;
      pic.data[i] = i % 4 === 3 ? 255 : x >>> 24;
    }
    g.putImageData(pic, 0, 0);
    return canvas.toDataURL().split(',')[1];
  });
  const buffer = Buffer.from(data, 'base64');
  for (let i=0; i<5; i++) {
    await page.goto(base+'/tools/image-compress');
    await page.locator('.iw input[type=file]').setInputFiles({name:'test.png', mimeType:'image/png', buffer});
    await page.evaluate(() => {
      document.querySelector('[name=max_edge]').value = '900';
      document.querySelector('#submitBtn').addEventListener('click', () => {
        window.start = performance.now();
        let previous = start;
        window.gap = 0;
        window.frameCount = 0;
        function frame(t) {
          window.frameCount++;
          gap = Math.max(gap, t-previous);
          previous = t;
          if (document.querySelector('#busy').textContent === '成功 1 / 1') {
            window.elapsed = performance.now() - start;
          } else requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
      }, {once:true});
    });
    const result = page.waitForResponse(r => r.url().endsWith('/image-compress/process'));
    await page.click('#submitBtn');
    assert.equal((await result).status(), 200);
    await page.waitForFunction(() => window.elapsed && window.first !== null);
    const decoded = await page.locator('.iw-pair img[alt="结果"]').evaluate(async img => {
      img.loading = 'eager';
      await img.decode();
      return [img.naturalWidth, img.naturalHeight];
    });
    assert.deepEqual(decoded, [900, 600]);
    rows.push({i, inputBytes:buffer.length,
      ...await page.evaluate(() => ({first:window.first, elapsed:window.elapsed,
        frames:window.frameCount, gap:window.gap}))});
  }
  await context.close();
}

async function main() {
  const server = spawn(python, ['-B','-X','utf8',path.join(__dirname,'toolkit_lab.py')],
    {stdio:['pipe','pipe','inherit']});
  const lines = createInterface({ input:server.stdout });
  let browser;
  try {
    for await (const line of lines) {
      if (!line.startsWith('LAB ')) continue;
      const [, port, startup, staticSql] = line.split(' ');
      const base = 'http://127.0.0.1:' + port;
      browser = await chromium.launch({channel:'chrome'});
      const data = { browser:browser.version(), startup:+startup, staticSql:+staticSql, rows:[] };
      if (process.argv[4] === '--verify') {
        await require('./toolkit_verify.cjs')(browser, base);
        return;
      }
      if (process.argv[4] === '--large') {
        await largeSample(browser, base, data.rows);
        writeFileSync(output, JSON.stringify(data));
        return;
      }
      for (const [width, weak] of [[1440,false],[390,false],[390,true]]) {
        await run(browser, base, width, weak, data.rows);
        writeFileSync(output, JSON.stringify(data));
      }
      return;
    }
    throw Error('Lab startup failed');
  } finally {
    if (browser) await browser.close();
    if (server.exitCode === null) {
      const closed = once(server,'exit');
      server.stdin.end('\n');
      await closed;
    }
  }
}
main().catch(error => {console.error(error); process.exitCode=1;});
