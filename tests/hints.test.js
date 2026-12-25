import test from 'node:test';
import assert from 'node:assert/strict';
import { browserInfo, browserWarning, isMac, isLogitech, brightness, cameraAdvice } from '../src/hints.js';

const CHROME_MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const SAFARI = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15';
const FIREFOX = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0';
const EDGE = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0';
const IPAD_CHROME = 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1';

test('Browser: nur Google Chrome ohne Warnung', () => {
  assert.equal(browserWarning(browserInfo(CHROME_MAC)), null);
  assert.equal(browserWarning(browserInfo(CHROME_MAC, [{ brand: 'Google Chrome' }, { brand: 'Chromium' }])), null);
  for (const ua of [SAFARI, FIREFOX, EDGE, IPAD_CHROME]) assert.ok(browserWarning(browserInfo(ua)), ua);
  assert.equal(browserInfo(SAFARI).name, 'Safari');
  assert.equal(browserInfo(FIREFOX).name, 'Firefox');
  assert.equal(browserInfo(EDGE).name, 'Microsoft Edge');
  assert.ok(browserInfo(EDGE).chromium);
  assert.ok(browserInfo(IPAD_CHROME).ios);
  assert.match(browserWarning(browserInfo(FIREFOX)), /nur in Google Chrome/);
  assert.match(browserWarning(browserInfo(FIREFOX, [{ brand: 'Chromium' }])), /nur in Google Chrome/);
  assert.match(browserWarning(browserInfo(EDGE)), /nur dort getestet/);
});

test('Mac und Logitech erkennen', () => {
  assert.ok(isMac(CHROME_MAC, 'MacIntel'));
  assert.ok(!isMac(FIREFOX, 'Win32'));
  assert.ok(!isMac(IPAD_CHROME, 'MacIntel'));
  assert.ok(isLogitech('HD Pro Webcam C920 (046d:082d)'));
  assert.ok(isLogitech('Logitech BRIO'));
  assert.ok(!isLogitech('FaceTime HD Camera'));
});

test('Kamera-Check: dunkel, hell, langsam, Weichzeichner – passend für Mac und Logitech', () => {
  const px = (v, n = 100) => new Uint8ClampedArray(Array.from({ length: n }, () => [v, v, v, 255]).flat());
  assert.ok(brightness(px(10), 1).mean < 20);
  assert.equal(brightness(px(255), 1).clipped, 1);
  const ok = { fps: 30, light: brightness(px(120), 1), mac: false, logi: false };
  assert.deepEqual(cameraAdvice(ok), []);
  const dark = cameraAdvice({ ...ok, light: brightness(px(15), 1), fps: 15, asked: 30, mac: true, logi: true });
  assert.deepEqual(dark.map((a) => a.id), ['dark', 'slow']);
  const slow = dark[1];
  assert.match(slow.title, /15 statt 30/);
  assert.ok(slow.steps.some(([k]) => k === 'RightLight und HDR aus'));
  assert.ok(slow.steps.some(([k]) => k === 'Videoeffekte am Mac'));
  const win = cameraAdvice({ ...ok, fps: 12, mac: false, logi: false });
  assert.ok(!win[0].steps.some(([k]) => /Mac|Logi/.test(k)));
  assert.equal(cameraAdvice({ ...ok, light: brightness(px(255), 1) })[0].id, 'bright');
  assert.equal(cameraAdvice({ ...ok, blurred: true, mac: true })[0].id, 'blur');
  assert.equal(cameraAdvice({ ...ok, logi: true, reminder: true })[0].id, 'logi');
  assert.deepEqual(cameraAdvice({ ...ok, logi: true, reminder: false }), []);
});
