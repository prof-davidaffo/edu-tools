const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function appContext() {
  const elements = {};
  const element = id => elements[id] ||= {
    value: '', textContent: '', innerHTML: '', options: [],
    addEventListener(type, fn) { this[type] = fn; },
    appendChild(item) { this.options.push(item); if (!this.value) this.value = item.value; },
    querySelectorAll() { return []; }
  };
  const document = { addEventListener() {}, getElementById: element, createElement() { return { value: '', textContent: '' }; } };
  const context = { document, location: { protocol: 'file:' }, localStorage: { getItem() { return JSON.stringify({ A: Array.from({ length: 10 }, (_, i) => `S${i}`) }); } }, console, navigator: {} };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync('app.js', 'utf8'), context);
  return { context, element };
}

test('complemento a 2 valida la larghezza e gestisce gli spazi', () => {
  const { context: c } = appContext();
  assert.equal(c.toComplement2(-5n, 8), '11111011');
  assert.equal(c.fromComplement2('1111 1011', 8), -5n);
  assert.throws(() => c.fromComplement2('100000000', 8), /massimo/);
  assert.throws(() => c.toComplement2(128n, 8), /Fuori intervallo/);
});

test('IEEE conserva i bit, inclusi zero negativo e NaN', () => {
  const { context: c } = appContext();
  assert.equal(c.floatToHex32(-13.25), 'c1540000');
  assert.equal(c.hexToFloat32('0x3f 80 00 00'), 1);
  assert.ok(Object.is(c.hexToFloat32('80000000'), -0));
  assert.ok(Number.isNaN(c.hexToFloat32('7fc00001')));
});

test('conversioni e calcolo binario rifiutano input errati', () => {
  const { context: c } = appContext();
  assert.throws(() => c.parseInBase('-', 2), /cifra/);
  assert.equal(c.toBaseString(c.parseInBase('7F', 16), 2), '1111111');
  assert.match(c.binaryColumn(8n, 3n, 'sub'), /prestito/);
  assert.match(c.binaryColumn(7n, 1n, 'add'), /riporto/);
});

test('gruppi distribuiti includono ogni persona esattamente una volta', () => {
  const { context: c, element: el } = appContext();
  c.initGroupGenerator();
  vm.runInContext('renderGroups = (container, groups) => { globalThis.testGroups = groups; }', c);
  el('groups-size').value = '6'; el('groups-remainder-mode').value = 'distribute'; el('groups-mode').value = 'size';
  el('groups-generate').click();
  assert.equal(c.testGroups.flat().length, 10);
  assert.equal(new Set(c.testGroups.flat()).size, 10);
  el('groups-mode').value = 'count'; el('groups-size').value = '3'; el('groups-generate').click();
  assert.deepEqual(Array.from(c.testGroups, group => group.length), [4, 3, 3]);
  el('groups-absent').value = 'S3'; el('groups-generate').click();
  assert.equal(c.testGroups.flat().length, 9);
  assert.ok(!c.testGroups.flat().includes('S3'));
});

test('script Forms usa il modulo creato e distingue la modalità quiz', () => {
  const { context: c } = appContext();
  const text = '1. Domanda\n*a) Sì\nb) No';
  const quiz = c.buildFormScript(text, { title: 'Test', quizMode: true, limitCheckbox: false, limitValue: 3 }).script;
  const form = c.buildFormScript(text, { title: 'Test', quizMode: false, limitCheckbox: false, limitValue: 3 }).script;
  assert.match(quiz, /form\.getEditUrl\(\)/);
  assert.match(quiz, /createChoice\("Sì", true\)/);
  assert.match(form, /createChoice\("Sì"\)/);
  assert.doesNotMatch(form, /setPoints/);
});

test('service worker salva gli asset e serve la pagina dalla cache offline', async () => {
  const handlers = {}, responses = new Map(), scope = 'https://example.test/edu/';
  const cache = { async addAll(files) { for (const file of files) responses.set(new URL(file, scope).href, { file }); } };
  const context = {
    URL, Promise,
    self: { location: { origin: 'https://example.test' }, registration: { scope }, clients: { claim() {} }, skipWaiting() {}, addEventListener(name, fn) { handlers[name] = fn; } },
    caches: { async open() { return cache; }, async keys() { return ['other-app', 'edu-tools-app-old']; }, async delete(key) { assert.equal(key, 'edu-tools-app-old'); }, async match(key) { return responses.get(typeof key === 'string' ? key : key.url); } },
    fetch() { throw new Error('offline'); }
  };
  vm.createContext(context); vm.runInContext(fs.readFileSync('sw.js', 'utf8'), context);
  let pending;
  handlers.install({ waitUntil(promise) { pending = promise; } }); await pending;
  handlers.activate({ waitUntil(promise) { pending = promise; } }); await pending;
  handlers.fetch({ request: { method: 'GET', mode: 'navigate', url: scope }, respondWith(promise) { pending = promise; } });
  assert.equal((await pending).file, './index.html');
  handlers.fetch({ request: { method: 'GET', mode: 'same-origin', url: scope + 'app.js' }, respondWith(promise) { pending = promise; } });
  assert.equal((await pending).file, './app.js');
});
