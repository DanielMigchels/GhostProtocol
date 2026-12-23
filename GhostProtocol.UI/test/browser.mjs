import assert from 'node:assert/strict';
import { join } from 'node:path';
import { chromium } from 'playwright';

const base = process.env.GAME_URL || 'http://127.0.0.1:8080';
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
const errors = [];
const roomName = `Smoke ${Date.now()}`;
async function client(name) {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 } });
  page.setDefaultTimeout(30000);
  // Software WebGL on CI uses the same low preset available in Field settings.
  await page.addInitScript(() => localStorage.setItem('gp-low', 'true'));
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('response', (res) => {
    if (!res.ok()) errors.push(`${res.status()} ${res.url()}`);
  });
  page.on('request', (req) => assert.equal(new URL(req.url()).origin, new URL(base).origin));
  const frames = [];
  page.on('websocket', (socket) =>
    socket.on('framereceived', ({ payload }) => {
      const packet = JSON.parse(payload);
      frames.push(packet);
      if (frames.length > 1000) frames.shift();
    })
  );
  await page.goto(base);
  await page.waitForSelector('#status.online');
  await page.fill('#name', name);
  return { page, frames };
}
async function capture(page, name) {
  if (process.env.GAME_SCREENSHOTS)
    await page.screenshot({ path: join(process.env.GAME_SCREENSHOTS, `${name}.png`) });
}
async function until(condition, reason) {
  for (let i = 0; i < 150; i++) {
    if (condition()) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw Error(reason);
}
async function enter(page) {
  await page.bringToFront();
  await page.waitForSelector('#hud');
  assert.ok(await page.isHidden('#pause'), 'Unexpected entry prompt');
  assert.equal(await page.locator('#ammo').count(), 0);
  await page.waitForFunction(() => document.pointerLockElement?.id === 'world');
}
try {
  const { page: host, frames } = await client('North');
  await host.click('#shuffle');
  const generated = await host.inputValue('#name');
  assert.match(generated, /^[A-Z][a-z]+ [1-6]-[1-9]$/);
  assert.equal(await host.evaluate(() => localStorage.getItem('gp-name')), generated);
  await capture(host, 'home');
  await host.fill('#name', 'North');
  await host.click('#create');
  await host.fill('#title', roomName);
  await host.fill('#password', 'sample-room');
  await host.click('#creation button');
  await host.waitForSelector('#lobby');
  assert.equal(await host.isChecked('#pistol'), true);
  assert.equal(frames.find((m) => m.type === 'lobby').rules.pistol, true);
  const { page: guest, frames: guestFrames } = await client('South');
  await guest.click('#join');
  const roomButton = guest.locator('#roomList button').filter({ hasText: roomName });
  await roomButton.focus();
  await host.uncheck('#aid');
  await roomButton.filter({ hasText: 'Aim aid off' }).waitFor();
  assert.ok(
    await roomButton.evaluate((button) => button === document.activeElement),
    'Refresh lost room focus'
  );
  await host.check('#aid');
  await roomButton.filter({ hasText: 'Aim aid on' }).waitFor();
  await roomButton.click();
  await guest.fill('#entry', 'incorrect');
  await guest.click('#unlock button');
  await guest.waitForSelector('#error');
  assert.match(await guest.innerText('#error'), /Incorrect/);
  assert.ok(!guestFrames.some((m) => m.type === 'lobby'));
  await guest.fill('#entry', 'sample-room');
  await guest.click('#unlock button');
  await guest.waitForSelector('#lobby');
  assert.equal(await guest.locator('#mode button:disabled').count(), 2);
  await host.click('#mode [value=ffa]');
  await guest.waitForSelector('#mode [value=ffa][aria-pressed=true]');
  await host.click('#mode [value=tdm]');
  await guest.waitForSelector('#mode [value=tdm][aria-pressed=true]');
  await guest.fill('#message', 'Ready for round one');
  await guest.click('#chat button');
  await guest.click('#ready');
  await host.getByText('South: Ready for round one').waitFor();
  await until(
    () => frames.some((m) => m.type === 'lobby' && m.players.some((p) => p.name === 'South' && p.ready)),
    'Ready state not synced'
  );
  await capture(host, 'lobby');
  await host.click('#start');
  await guest.waitForSelector('#hud');
  assert.ok(await guest.isHidden('#pause'));
  await enter(host);
  const first = frames.find((m) => m.type === 'state');
  assert.equal(first.seen.length, 0);
  assert.equal(first.players.length, 2);
  assert.deepEqual(first.tickets, [50, 50]);
  assert.ok(guestFrames.some((m) => m.type === 'state' && m.wind === first.wind));
  await capture(host, 'spawn');
  await host.keyboard.press('Escape');
  await host.waitForSelector('#pause');
  await host.keyboard.press('Escape');
  await host.waitForSelector('#pause', { state: 'hidden' });
  await host.keyboard.down('Shift');
  await host.keyboard.down('w');
  await until(
    () => frames.some((m) => m.type === 'state' && Math.abs(m.self.position.x - first.self.position.x) > 1.2),
    'Spawn exit blocked'
  );
  const sprint = frames.find((m) => m.type === 'state' && m.self.speed > 7);
  assert.ok(sprint, 'No sprint movement was recorded');
  const aimStarted = performance.now();
  await host.mouse.down({ button: 'right' });
  await host.keyboard.up('w');
  await host.keyboard.down('f');
  await host.waitForSelector('#point');
  console.log(
    `Scope visible after sprint in ${Math.round(performance.now() - aimStarted)} ms including automation and software rendering.`
  );
  await capture(host, 'lens');
  await host.keyboard.up('f');
  await host.waitForSelector('#point', { state: 'hidden' });
  await host.keyboard.up('Shift');
  await host.mouse.up({ button: 'right' });
  await host.mouse.click(480, 320);
  await until(
    () => frames.some((m) => m.type === 'state' && m.self.ammo === 4),
    'Shot did not consume a round'
  );
  await until(
    () => frames.some((m) => m.type === 'state' && m.self.ammo === 4 && !m.self.cooldown),
    'Bolt did not close'
  );
  await host.mouse.wheel(0, 120);
  await until(
    () => frames.some((m) => m.type === 'state' && m.self.pistol && m.self.ammo === 10),
    'Pistol unavailable'
  );
  await until(
    () => frames.some((m) => m.type === 'state' && m.self.pistol && !m.self.cooldown),
    'Pistol still switching'
  );
  await capture(host, 'pistol');
  await host.mouse.click(480, 320);
  await until(
    () =>
      frames.some(
        (m) => m.type === 'state' && m.self.sidearm === 9 && m.self.rifle === 4 && !m.self.cooldown
      ),
    'Sidearm shot'
  );
  await host.keyboard.press('q');
  await until(
    () =>
      frames.some(
        (m) =>
          m.type === 'state' &&
          !m.self.pistol &&
          m.self.sidearm === 9 &&
          m.self.rifle === 4 &&
          !m.self.cooldown
      ),
    'Rifle not restored'
  );
  await host.keyboard.press('r');
  await until(
    () => frames.some((m) => m.type === 'state' && m.self.sidearm === 9 && m.self.rifle === 5),
    'Rifle not reloaded'
  );
  await host.keyboard.down('Tab');
  await host.waitForSelector('#score');
  await host.keyboard.up('Tab');
  await guest.bringToFront();
  if (await guest.isHidden('#pause')) await guest.keyboard.press('Escape');
  await guest.click('#pause .leave');
  await guest.waitForSelector('#home');
  await host.waitForSelector('#score');
  await host.waitForSelector('#lobby');
  console.log(
    'Two browsers: protected lobby, chat, shared round, movement, scope, ammo, results and return passed.'
  );
  if (!process.env.GAME_FULL_ROUND) await guest.close();
  await host.uncheck('#pistol');
  await until(
    () => frames.findLast((m) => m.type === 'lobby').rules.pistol === false,
    'Pistol still enabled'
  );
  await host.click('#mode [value=ffa]');
  await until(() => frames.findLast((m) => m.type === 'lobby').rules.mode === 'ffa', 'Mode change failed');
  await host.uncheck('#aid');
  await until(() => frames.findLast((m) => m.type === 'lobby').rules.aid === false, 'Aim aid still enabled');
  await host.click('#addBot');
  await host
    .locator('#roster')
    .getByText(/^[A-Z][a-z]+ [1-6]-[1-9]$/)
    .waitFor();
  frames.length = 0;
  await host.click('#start');
  await enter(host);
  await until(
    () => frames.some((m) => m.type === 'state' && m.players.some((p) => p.difficulty === 2)),
    'No bot in match'
  );
  await host.keyboard.press('q');
  await host.mouse.wheel(0, -100);
  await host.mouse.click(480, 320);
  await until(
    () => frames.some((m) => m.type === 'state' && m.self.ammo === 4),
    'Rifle-only match not playable'
  );
  assert.ok(!frames.some((m) => m.type === 'state' && m.self.pistol));
  await host.mouse.down({ button: 'right' });
  await host.keyboard.down('f');
  await host.waitForSelector('#scope');
  assert.ok(await host.isHidden('#point'));
  await host.keyboard.up('f');
  await host.mouse.up({ button: 'right' });
  await host.evaluate(() => document.exitPointerLock());
  await host.click('#pause .leave');
  await host.waitForSelector('#home');
  assert.deepEqual(errors, []);
  console.log('Solo bot match, rifle-only rules and clean disconnect passed.');
  if (process.env.GAME_FULL_ROUND) {
    await host.click('#create');
    await host.click('#creation button');
    await host.waitForSelector('#lobby');
    await host.click('#mode [value=ffa]');
    await until(
      () => frames.findLast((m) => m.type === 'lobby').rules.mode === 'ffa',
      'Rematch setup failed'
    );
    await guest.click('#join');
    await roomButton.click();
    await guest.waitForSelector('#lobby');
    await host.selectOption('#level', '3');
    for (let i = 1; i <= 7; i++) {
      await host.click('#addBot');
      await until(
        () => frames.findLast((m) => m.type === 'lobby').players.length === i + 2,
        'Bot setup failed'
      );
    }
    assert.equal(new Set(frames.findLast((m) => m.type === 'lobby').players.map((p) => p.name)).size, 9);
    frames.length = 0;
    guestFrames.length = 0;
    await host.click('#start');
    await enter(host);
    await host.keyboard.down('w');
    await host.keyboard.down('Shift');
    await until(() => frames.some((m) => m.type === 'state' && m.seen.length), 'No first contact');
    const contact = frames.find((m) => m.type === 'state' && m.seen.length);
    await host.keyboard.up('w');
    await host.keyboard.up('Shift');
    await until(() => frames.some((m) => m.type === 'state' && !m.self.alive), 'No recorded death');
    const death = frames.find((m) => m.type === 'state' && !m.self.alive);
    await until(
      () => frames.some((m) => m.type === 'state' && m.self.alive && m.self.life > death.self.life),
      'Did not respawn'
    );
    const respawn = frames.find((m) => m.type === 'state' && m.self.life > death.self.life);
    assert.equal(respawn.seen.length, 0);
    console.log(
      `First visible opponent ${contact.time.toFixed(2)}s; protected respawn ${(respawn.time - death.time).toFixed(2)}s later than death.`
    );
    await host.waitForSelector('#score', { timeout: 240000 });
    const final = frames.find((m) => m.type === 'results');
    assert.equal(Math.max(...final.players.map((p) => p.kills)), 20);
    await until(() => guestFrames.some((m) => m.type === 'results'), 'Missing second scoreboard');
    assert.deepEqual(
      guestFrames.find((m) => m.type === 'results'),
      final
    );
    await host.waitForSelector('#lobby');
    await guest.waitForSelector('#lobby');
    assert.deepEqual(errors, []);
    console.log('A complete Free for All finished at 20 kills and returned to the lobby.');
  }
} finally {
  if (errors.length) console.error(errors.slice(0, 5));
  await browser.close();
}
