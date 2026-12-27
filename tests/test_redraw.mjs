// The page is only touched when something changed. Run: node tests/test_redraw.mjs
import assert from 'node:assert/strict';
import { fakeLS } from './test-support/fake-ls.mjs';

let count = 0;
async function test(name, fn) { await fn(); count++; console.log('ok -', name); }

await test('the overview strip is redrawn when something visible changed, and only then', async () => {
  const f = fakeLS(); await f.flush();
  let scroll = 0, clientWidth = 200;
  Object.assign(f.ws.visualizer, { getScrollLeft: () => scroll, setScrollLeft(v) { scroll = v; }, audio: { chunks: [[new Float32Array(1000).fill(0.5)]] } });
  Object.defineProperty(f.w.HTMLCanvasElement.prototype, 'clientWidth', { configurable: true, get: () => clientWidth });
  const redraws = change => { change?.(); f.canvasCalls.length = 0; f.advance(500); return f.canvasCalls.filter(([name]) => name === 'clearRect').length; };
  assert.equal(redraws(), 1, 'first drawing');
  assert.equal(redraws(), 0, 'nothing changed');
  assert.equal(redraws(() => { f.ws.currentTime = 0.01; }), 0, 'the play line moved less than a pixel');
  assert.equal(redraws(() => { f.ws.currentTime = 5; }), 1, 'the play line moved');
  assert.equal(redraws(() => { f.regions[0].selected = true; }), 1, 'a segment was selected');
  assert.equal(redraws(() => { f.regions[0].end = 8; }), 1, 'a segment was resized');
  assert.equal(redraws(() => { f.regions.pop(); }), 1, 'a segment was deleted');
  assert.equal(redraws(() => { f.ws.zoom = 4; }), 1, 'zoomed');
  assert.equal(redraws(() => { scroll = 0.5; }), 1, 'scrolled');
  assert.equal(redraws(() => { clientWidth = 300; }), 1, 'the window was resized');
  assert.equal(redraws(() => { f.ws.visualizer.audio = { chunks: [[new Float32Array(1000).fill(0.2)]] }; }), 1, 'another file');
  assert.equal(redraws(), 0, 'nothing changed again');
  f.dom.window.close();
});

console.log(`\n${count} tests passed`);
