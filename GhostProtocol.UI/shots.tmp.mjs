import { chromium } from 'playwright';
import { join } from 'node:path';

const base = process.env.GAME_URL;
const out = process.env.OUT;
const only = process.env.ONLY?.split(',');
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
const logs = [];
async function open(width, height) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.addInitScript(() => localStorage.setItem('gp-low', 'true'));
  page.on('pageerror', (e) => logs.push(e.message));
  page.on('console', (m) => m.type() === 'error' && logs.push(m.text()));
  await page.goto(base);
  await page.waitForSelector('#status.online');
  await page.waitForTimeout(600);
  return page;
}
const shot = (page, name) => (!only || only.includes(name.split('-')[0])) && page.screenshot({ path: join(out, `${name}.png`) });
try {
  for (const [w, h] of [
    [960, 640],
    [1440, 900],
    [1920, 1080],
    [420, 860]
  ]) {
    const p = await open(w, h);
    await shot(p, `home-${w}`);
    await p.close();
  }
  const host = await open(960, 640);
  await host.fill('#name', 'Walnut 2-4');
  await host.click('#create');
  await host.waitForTimeout(300);
  await shot(host, 'create-960');
  await host.fill('#title', 'Ridge Watch');
  await host.fill('#password', 'oak');
  await host.click('#creation button');
  await host.waitForSelector('#lobby');
  await host.click('#addBot');
  await host.waitForTimeout(300);
  await host.click('#addBot');
  await host.fill('#message', 'Wind is left to right, full value.');
  await host.click('#chat button');
  const guest = await open(960, 640);
  await guest.fill('#name', 'Badger 1-1');
  await guest.click('#join');
  await guest.waitForSelector('#roomList button');
  await guest.waitForTimeout(400);
  await shot(guest, 'browser-960');
  await guest.locator('#roomList button').first().click();
  await guest.fill('#entry', 'pine');
  await guest.click('#unlock button');
  await guest.waitForSelector('#error');
  await shot(guest, 'error-960');
  await guest.fill('#entry', 'oak');
  await guest.click('#unlock button');
  await guest.waitForSelector('#lobby');
  await guest.click('#ready');
  await host.waitForTimeout(500);
  await shot(host, 'lobby-960');
  await host.setViewportSize({ width: 1440, height: 900 });
  await host.waitForTimeout(300);
  await shot(host, 'lobby-1440');
  await host.setViewportSize({ width: 420, height: 860 });
  await host.waitForTimeout(300);
  await shot(host, 'lobby-420');
  await host.setViewportSize({ width: 960, height: 640 });
  await host.click('#set .options');
  await host.waitForTimeout(300);
  await shot(host, 'options-960');
  await host.click('#done');
  await host.click('#start');
  await host.waitForSelector('#hud');
  await host.waitForTimeout(1500);
  await host.keyboard.press('Escape');
  await host.waitForSelector('#pause');
  await host.waitForTimeout(300);
  await shot(host, 'pause-960');
  await host.click('#resume');
  await host.waitForTimeout(500);
  await host.keyboard.down('Tab');
  await host.waitForSelector('#score');
  await host.waitForTimeout(300);
  await shot(host, 'score-960');
  await host.keyboard.up('Tab');
} finally {
  console.log(logs.length ? logs.join('\n') : 'no page errors');
  await browser.close();
}
