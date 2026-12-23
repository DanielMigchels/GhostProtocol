import assert from 'node:assert/strict';
import { join } from 'node:path';
import { chromium } from 'playwright';

const base = process.env.GAME_URL || 'http://127.0.0.1:8080';
// The default pass covers the main flow quickly; GAME_THOROUGH=1 adds the slower checks.
const thorough = process.env.GAME_THOROUGH === '1';
const fullRound = thorough && !!process.env.GAME_FULL_ROUND;
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
const errors = [];
const roomName = `Smoke ${Date.now()}`;
async function client(name, intercept) {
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
  const record = (packet) => {
    frames.push(packet);
    if (frames.length > 1000) frames.shift();
  };
  if (intercept)
    // Relay the socket so a check can add, hold and order server events.
    await page.routeWebSocket(/\/ws$/, (socket) => {
      const server = socket.connectToServer();
      const send = (packet) => {
        record(packet);
        socket.send(JSON.stringify(packet));
      };
      socket.onMessage((message) => server.send(message));
      server.onMessage((message) => intercept(JSON.parse(message), send));
    });
  else
    page.on('websocket', (socket) =>
      socket.on('framereceived', ({ payload }) => record(JSON.parse(payload)))
    );
  await page.goto(base);
  await page.waitForSelector('#status.online');
  await page.fill('#name', name);
  return { page, frames };
}
// Share of pixels that differ noticeably between two PNG captures of the same area.
async function difference(a, b) {
  const lab = await browser.newPage();
  const share = await lab.evaluate(
    async ([a, b]) => {
      const pixels = async (data) => {
        const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
        const context = new OffscreenCanvas(image.width, image.height).getContext('2d');
        context.drawImage(image, 0, 0);
        return context.getImageData(0, 0, image.width, image.height).data;
      };
      const [x, y] = await Promise.all([pixels(a), pixels(b)]);
      let changed = 0;
      for (let i = 0; i < x.length; i += 4)
        if (Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2]) > 30)
          changed++;
      return changed / (x.length / 4);
    },
    [a.toString('base64'), b.toString('base64')]
  );
  await lab.close();
  return share;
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
  // A staged fall that the host sees just before the server ends the round. Later packets wait until it is checked.
  let finalFall, ended, held, inject;
  const { page: host, frames } = await client('North', (packet, send) => {
    inject = send;
    if (held) return held.push(() => send(packet));
    if (packet.type === 'results' && finalFall) {
      send(finalFall);
      finalFall = undefined;
      ended = true;
      held = [];
    }
    send(packet);
  });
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
  if (thorough) {
    await roomButton.focus();
    await host.uncheck('#aid');
    await roomButton.filter({ hasText: 'Aim aid off' }).waitFor();
    assert.ok(
      await roomButton.evaluate((button) => button === document.activeElement),
      'Refresh lost room focus'
    );
    await host.check('#aid');
    await roomButton.filter({ hasText: 'Aim aid on' }).waitFor();
  }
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
  assert.equal(await guest.locator('#mode [value=ffa][aria-pressed=true]').count(), 1);
  assert.equal(frames.find((m) => m.type === 'lobby').rules.mode, 'ffa');
  await host.click('#mode [value=tdm]');
  await guest.waitForSelector('#mode [value=tdm][aria-pressed=true]');
  if (thorough) {
    await host.click('#mode [value=ffa]');
    await guest.waitForSelector('#mode [value=ffa][aria-pressed=true]');
    await host.click('#mode [value=tdm]');
    await guest.waitForSelector('#mode [value=tdm][aria-pressed=true]');
  }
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
  const living = frames.findLast((m) => m.type === 'state');
  const hostId = frames.find((m) => m.type === 'joined').id;
  inject({
    type: 'down',
    id: hostId,
    life: living.self.life,
    position: living.self.position,
    yaw: living.self.yaw,
    pitch: living.self.pitch,
    eyeHeight: living.self.eyeHeight,
    velocity: { x: 0, y: 0, z: 0 },
    direction: { x: 0, y: 0, z: 1 },
    force: 6
  });
  inject({ type: 'eliminatedBy', life: living.self.life, name: '<South & Co>' });
  await host.waitForSelector('#death-tag');
  assert.equal(await host.locator('#death-callsign').textContent(), '<South & Co>');
  assert.equal(await host.locator('#death-callsign').locator('*').count(), 0);
  assert.ok(await guest.isHidden('#death-tag'), 'A witness should not see the victim’s tag');
  await capture(host, 'death-tag');
  inject({ ...living, self: { ...living.self, life: living.self.life + 1 } });
  await host.waitForSelector('#death-tag', { state: 'hidden' });
  inject({ type: 'eliminatedBy', life: living.self.life, name: 'Stale' });
  assert.ok(await host.isHidden('#death-tag'), 'An old death must not restore the tag');
  const reloadPose = await host.evaluate(async () => {
    const { weapon } = await import('/weapon.js');
    const gun = weapon();
    const state = {
      swap: 1,
      ads: 0,
      reload: 0,
      pistol: true,
      sprint: 0,
      cycle: 1,
      kick: 0,
      walk: 0,
      bob: 0,
      prone: 0,
      rifle: 4,
      sidearm: 9,
      wounded: false,
      dt: 0.016
    };
    const rifle = gun.children[0];
    gun.update(state);
    const held = rifle.position.y;
    gun.update({ ...state, reload: 0.4 });
    const dropped = rifle.position.y;
    gun.update(state);
    return { held, dropped, restored: rifle.position.y };
  });
  assert.ok(reloadPose.dropped < reloadPose.held - 0.8, 'Rifle did not drop for the pistol reload');
  assert.equal(reloadPose.restored, reloadPose.held, 'Rifle did not return after reload interruption');
  const first = frames.find((m) => m.type === 'state');
  assert.equal(first.seen.length, 0);
  assert.equal(first.players.length, 2);
  assert.deepEqual(first.tickets, [50, 50]);
  assert.ok(guestFrames.some((m) => m.type === 'state' && m.wind === first.wind));
  await capture(host, 'spawn');
  await host.keyboard.press('Escape');
  await host.waitForSelector('#pause');
  await host.keyboard.press('Escape');
  assert.ok(await host.isVisible('#pause'), 'Escape should not resume a paused match');
  assert.equal(await host.evaluate(() => document.pointerLockElement), null);
  await host.evaluate(() => {
    document.getElementById('world').requestPointerLock = () =>
      Promise.reject(new DOMException('Activation required', 'NotAllowedError'));
  });
  await host.click('#resume');
  await host.getByText('Mouse capture was blocked. Click Resume to continue.').waitFor();
  assert.ok(await host.isVisible('#pause'), 'Pause menu closed without mouse capture');
  await host.evaluate(() => {
    delete document.getElementById('world').requestPointerLock;
  });
  await host.click('#resume');
  await host.waitForSelector('#pause', { state: 'hidden' });
  await host.waitForFunction(() => document.pointerLockElement?.id === 'world');
  await host.keyboard.down('Shift');
  await host.keyboard.down('w');
  await until(
    () => frames.some((m) => m.type === 'state' && Math.abs(m.self.position.x - first.self.position.x) > 1.2),
    'Spawn exit blocked'
  );
  const sprint = frames.find((m) => m.type === 'state' && m.self.speed > 7);
  assert.ok(sprint, 'No sprint movement was recorded');
  if (thorough)
    await until(
      () =>
        frames.some(
          (m) => m.type === 'state' && m.self.heart > first.self.heart + 0.02 && m.self.beat > first.self.beat
        ),
      'Sprinting did not raise the heartbeat'
    );
  await host.keyboard.press('Space');
  await until(() => frames.some((m) => m.type === 'state' && m.self.air), 'Jump did not leave the ground');
  await until(
    () => frames.findLast((m) => m.type === 'state' && m.self.alive)?.self.air === false,
    'Jump never landed'
  );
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
    () => frames.some((m) => m.type === 'state' && m.self.ammo === 4 && m.self.bolt > 0),
    'Bolt was not worked after the shot'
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
  if (thorough) {
    await host.mouse.click(480, 320);
    await until(
      () =>
        frames.some(
          (m) => m.type === 'state' && m.self.sidearm === 9 && m.self.rifle === 4 && !m.self.cooldown
        ),
      'Sidearm shot'
    );
    await host.keyboard.press('r');
    await until(
      () => frames.some((m) => m.type === 'state' && m.self.pistol && m.self.reload > 0),
      'Pistol reload did not start'
    );
    await until(
      () =>
        frames.some((m) => m.type === 'state' && m.self.pistol && m.self.sidearm === 10 && !m.self.reload),
      'Pistol reload did not finish'
    );
  }
  const sidearm = 10;
  await host.keyboard.press('q');
  await until(
    () =>
      frames.some(
        (m) =>
          m.type === 'state' &&
          !m.self.pistol &&
          m.self.sidearm === sidearm &&
          m.self.rifle === 4 &&
          !m.self.cooldown
      ),
    'Rifle not restored'
  );
  await host.keyboard.press('r');
  await until(
    () => frames.some((m) => m.type === 'state' && m.self.sidearm === sidearm && m.self.rifle === 5),
    'Rifle not reloaded'
  );
  await host.keyboard.down('Tab');
  await host.waitForSelector('#score');
  assert.ok(await host.locator('#score').evaluate((node) => node.classList.contains('in-world')));
  assert.equal(await host.locator('#scores .person.me').count(), 1);
  assert.match(await host.locator('#scores .person.me').innerText(), /North/);
  await capture(host, 'clipboard');
  await host.keyboard.up('Tab');
  await host.waitForSelector('#score', { state: 'hidden' });
  // The guest leaving ends the round.
  if (thorough) {
    // Stage the guest's body falling in the host's view at that moment.
    const last = frames.findLast((m) => m.type === 'state');
    const { position, yaw, pitch, eyeHeight } = last.self;
    // Close enough that cover cannot hide it, centred on the view ray even when the host looks up or down.
    const x = position.x + 2.2 * Math.sin(yaw),
      z = position.z - 2.2 * Math.cos(yaw);
    const floor = await host.evaluate(async ([x, z]) => (await import('/world.js')).ground(x, z), [x, z]);
    finalFall = {
      type: 'down',
      id: last.players.find((p) => p.name === 'South').id,
      life: 1,
      position: { x, y: Math.max(floor, position.y + eyeHeight + 2.2 * Math.tan(pitch) - 0.9), z },
      yaw: yaw + Math.PI,
      pitch: 0,
      eyeHeight: 1.65,
      pistol: true,
      reloadProgress: 0.32,
      velocity: { x: 0, y: 0, z: 0 },
      direction: { x: Math.sin(yaw), y: 0, z: -Math.cos(yaw) },
      force: 6
    };
    // Freeze the host's clock so slow software rendering cannot outlast the short finale.
    await host.clock.install();
    await host.clock.pauseAt(Date.now() + 1000);
    await guest.bringToFront();
    if (await guest.isHidden('#pause')) await guest.keyboard.press('Escape');
    await guest.click('#pause .leave');
    await until(() => ended, 'Round did not end on the staged fall');
    await host.bringToFront();
    // Weather, flags and the rifle hold still once the round ends, so only the body can change the picture.
    await host.clock.runFor(300);
    const falling = await host.screenshot();
    await capture(host, 'finale-start');
    await host.clock.runFor(800);
    const fallen = await host.screenshot();
    await capture(host, 'finale');
    assert.ok(await host.isHidden('#score'), 'Scoreboard covered the winning kill');
    const moved = await difference(falling, fallen);
    console.log(`Winning kill kept falling: ${(moved * 100).toFixed(1)}% of the view changed.`);
    assert.ok(moved > 0.002, 'Winning kill froze on screen');
    await host.clock.runFor(1000);
    assert.ok(await host.isVisible('#score'), 'Final standings missing after the finale');
    await host.clock.resume();
    const queue = held;
    held = undefined;
    queue.forEach((send) => send());
  } else {
    await guest.bringToFront();
    if (await guest.isHidden('#pause')) await guest.keyboard.press('Escape');
    await guest.click('#pause .leave');
    await until(() => frames.some((m) => m.type === 'results'), 'Round did not end when the guest left');
  }
  await guest.waitForSelector('#home');
  await host.waitForSelector('#lobby');
  console.log(
    'Two browsers: protected lobby, chat, shared round, movement, scope, ammo, results and return passed.'
  );
  if (!fullRound) await guest.close();
  if (thorough) {
    await host.uncheck('#pistol');
    await until(
      () => frames.findLast((m) => m.type === 'lobby').rules.pistol === false,
      'Pistol still enabled'
    );
    await host.click('#mode [value=ffa]');
    await until(() => frames.findLast((m) => m.type === 'lobby').rules.mode === 'ffa', 'Mode change failed');
    await host.uncheck('#aid');
    await until(
      () => frames.findLast((m) => m.type === 'lobby').rules.aid === false,
      'Aim aid still enabled'
    );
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
  }
  assert.deepEqual(errors, []);
  if (fullRound) {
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
