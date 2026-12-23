import { View } from './view.js';
import { clamp, ground, inside, vec } from './world.js';
import { Sound, describe } from './sound.js';

const $ = (id) => document.getElementById(id);
const labels = {
  west: 'West / Foundry',
  middle: 'Middle / Highpoint',
  east: 'East / Split Ridge',
  'west-middle': 'Medium / West + Middle',
  'middle-east': 'Medium / Middle + East',
  large: 'Large / All five sectors'
};
const levels = ['', 'Easy', 'Medium', 'Hard'];
const teams = ['Alpha', 'Bravo'];
const audio = new Sound();
const prefs = ['fov', 'sensitivity', 'volume', 'low', 'reduced', 'contrast', 'captions'];
const keys = new Set();
// Keep the last moments of the round on screen when it ends on a kill the player saw.
const FINALE = 2000;
let view,
  maps,
  ws,
  me,
  lobby,
  state,
  rules,
  page = 'home',
  playing = false,
  finale = false,
  finaleInput,
  scoreTimer,
  lastDown = -Infinity,
  active = false;
let yaw = 0,
  pitch = 0,
  stance = 0,
  aim = false,
  dying = false,
  lastBeat,
  latency = 0,
  pingTime,
  roomId,
  errorTimer,
  frameTime = 0;

function error(text, permanent = false) {
  clearTimeout(errorTimer);
  $('error').textContent = text;
  $('error').hidden = false;
  if (!permanent) errorTimer = setTimeout(() => ($('error').hidden = true), 4300);
}
function element(tag, text, style = '') {
  const el = document.createElement(tag);
  el.textContent = text;
  el.className = style;
  return el;
}
function action(text, handler) {
  const btn = element('button', text);
  btn.onclick = handler;
  return btn;
}
function send(type, body = {}) {
  if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type, ...body }));
  else error('Not connected. Waiting for server...');
}
function show(id) {
  page = id;
  for (const el of document.querySelectorAll('.panel')) el.hidden = el.id !== id;
  $('menu').hidden = !id;
  if (id) {
    playing = false;
    finale = false;
    clearTimeout(scoreTimer);
    state = null;
    release();
    view?.reset();
    $('hud').hidden = $('score').hidden = $('pause').hidden = true;
    audio.weather(0);
  }
  if (id === 'home') {
    lobby = null;
    $('log').replaceChildren();
    $('entry').value = $('password').value = '';
    $('unlock').hidden = true;
    view?.select('middle');
  }
  if (id === 'browser') send('list');
}
function callsign() {
  const name = $('name').value.trim();
  if (!name) {
    error('Enter a callsign first.');
    $('name').focus();
    return false;
  }
  localStorage.setItem('gp-name', name);
  return true;
}
function rooms(list) {
  const container = $('roomList');
  $('noRooms').hidden = list.length !== 0;
  if (
    !$('unlock').hidden &&
    !list.some((room) => room.id === roomId && room.phase === 'lobby' && room.count < 12)
  ) {
    $('unlock').hidden = true;
    $('entry').value = '';
  }

  // Keep live buttons attached across polls, including between pointer down and up.
  const previous = new Map(Array.from(container.children, (el) => [el.dataset.roomId, el]));
  for (const room of list) {
    let btn = previous.get(room.id);
    if (!btn) {
      btn = action('', () => {
        roomId = room.id;
        if (room.locked) {
          $('unlock').hidden = false;
          $('lockedRoom').textContent = room.title;
          $('entry').focus();
        } else send('join', { id: roomId, name: $('name').value });
      });
      btn.dataset.roomId = room.id;
      btn.append(element('span', ''), element('small', ''));
      container.append(btn);
    }
    previous.delete(room.id);
    btn.firstElementChild.textContent = `${room.title}  /  ${room.count} of 12${room.locked ? '  /  Locked' : ''}`;
    const r = room.rules;
    const mode = r.mode === 'tdm' ? 'Team Deathmatch' : 'Free for All';
    btn.lastElementChild.textContent = `${mode} · ${labels[r.layout]} · ${r.pistol ? 'Pistol' : 'Rifles only'} · Aim aid ${r.aid ? 'on' : 'off'} · ${latency} ms · ${room.phase}`;
    btn.disabled = room.phase !== 'lobby' || room.count >= 12;
  }
  for (const stale of previous.values()) stale.remove();
}
function preview(layout) {
  const c = $('preview'),
    ctx = c.getContext('2d'),
    map = maps[layout];
  if (c.dataset.layout === layout) return;
  c.dataset.layout = layout;
  ctx.fillStyle = '#091920';
  ctx.fillRect(0, 0, c.width, c.height);
  const sx = 460 / (map.right - map.left),
    sz = 87 / map.depth;
  const px = (x) => 10 + (x - map.left) * sx,
    pz = (z) => 96 + z * sz;
  for (let x = map.left; x < map.right; x++)
    for (let z = -map.depth; z < map.depth; z++) {
      if (!inside(map, x + 0.5, z + 0.5)) continue;
      const height = Math.max(0, ground(x, z));
      ctx.fillStyle = `hsl(180 24% ${23 + Math.floor(height / 2) * 5}%)`;
      ctx.fillRect(px(x), pz(z), sx + 0.5, sz + 0.5);
    }
  for (const b of map.blocks) {
    if (b.kind === 'roof') continue;
    ctx.fillStyle = b.kind === 'container' ? '#d6a16b' : '#99a8a5';
    ctx.fillRect(px(b.x - b.w / 2), pz(b.z - b.d / 2), b.w * sx, b.d * sz);
  }
  for (const p of map.spawns) {
    ctx.fillStyle = p.z > 0 ? '#deff55' : '#ff947e';
    ctx.fillRect(px(p.x) - 2, pz(p.z) - 2, 5, 5);
  }
  ctx.font = 'bold 22px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'white';
  ctx.shadowColor = '#000';
  ctx.shadowBlur = 4;
  for (const [x, z, name] of [
    [-72, 0, 'FOUNDRY'],
    [0, 0, 'HIGHPOINT'],
    [72, 0, 'RIDGE'],
    [0, -66, 'NORTH'],
    [0, 68, 'SOUTH']
  ]) {
    if (inside(map, x, z)) ctx.fillText(name, px(x), pz(z) + 5);
  }
  ctx.shadowBlur = 0;
}
function renderLobby(data) {
  lobby = data;
  show('lobby');
  rules = data.rules;
  const host = me === data.host;
  $('roomTitle').textContent = data.title;
  $('roomInfo').textContent =
    `${data.locked ? 'Protected' : 'Open'} · ${data.players.length}/12 · ${host ? 'Host' : 'Guest'}`;
  for (const button of $('mode').children) {
    button.disabled = !host;
    button.setAttribute('aria-pressed', String(button.value === rules.mode));
  }
  for (const id of ['layout', 'pistol', 'aid']) {
    $(id).disabled = !host;
    if (typeof rules[id] === 'boolean') $(id).checked = rules[id];
    else $(id).value = rules[id];
  }
  view.select(rules.layout);
  preview(rules.layout);
  $('bots').hidden = $('start').hidden = !host;
  $('addBot').disabled = data.players.length >= 12;
  $('roster').replaceChildren();
  for (const p of data.players) {
    const row = element('div', '', 'person');
    row.append(element('span', p.name + (p.id === me ? ' (you)' : '')));
    const status = p.difficulty
      ? levels[p.difficulty]
      : p.ready
        ? 'Ready'
        : p.id === data.host
          ? 'Host'
          : 'Waiting';
    row.append(element('small', status));
    if (rules.mode === 'tdm')
      row.append(
        host ? action(teams[p.team], () => send('team', { id: p.id })) : element('small', teams[p.team])
      );
    if (host && p.difficulty) row.append(action('Remove', () => send('remove', { id: p.id })));
    $('roster').append(row);
    if (p.id === me) $('ready').textContent = p.ready ? 'Unready' : 'Ready';
  }
}
function score(data, final = false) {
  const tdm = rules.mode === 'tdm';
  const seconds = Math.max(0, Math.ceil(600 - data.time));
  const clock = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  $('round').textContent = final
    ? 'Final scores · Returning to lobby'
    : tdm
      ? `Team Deathmatch / ${clock}`
      : 'Free for all / First to 20';
  $('scoreline').textContent = final
    ? data.result
    : tdm
      ? `Alpha ${data.tickets[0]} : ${data.tickets[1]} Bravo`
      : 'Standings';
  $('scores').replaceChildren();
  const line = (name, side, stats, mine = false) => {
    const row = element('div', '', mine ? 'person me' : 'person');
    row.append(element('span', name), element('span', side), element('strong', stats));
    $('scores').append(row);
  };
  line('Callsign', tdm ? 'Team' : '', 'Kills / Deaths');
  for (const p of [...data.players].sort((a, b) => b.kills - a.kills))
    line(p.name, tdm ? teams[p.team] : '', `${p.kills} / ${p.deaths}`, p.id === me);
}
function snapshot(msg) {
  if (!playing) return;
  const s = msg.self,
    spawn = !state || s.life !== state.self.life;
  if (spawn) {
    yaw = s.yaw;
    pitch = s.pitch;
    stance = 0;
    aim = false;
    dying = false;
    keys.clear();
  }
  state = msg;
  view.snapshot(state, spawn);
  $('black').classList.toggle('on', !s.alive);
  if (s.alive && lastBeat !== undefined && s.beat !== lastBeat) audio.heartbeat(s.heart);
  lastBeat = s.beat;
  audio.weather(msg.rain);
  if (keys.has('Tab')) score(msg);
}
function receive(msg) {
  switch (msg.type) {
    case 'error':
      error(msg.text);
      break;
    case 'pong':
      latency = Math.max(1, Math.round(performance.now() - pingTime));
      $('status').textContent = `Online · ${latency} ms`;
      break;
    case 'rooms':
      rooms(msg.rooms);
      break;
    case 'joined':
      me = msg.id;
      $('error').hidden = true;
      $('password').value = $('entry').value = '';
      break;
    case 'lobby':
      renderLobby(msg);
      break;
    case 'left':
      show('home');
      break;
    case 'chat': {
      const log = $('log');
      log.append(element('div', `${msg.name}: ${msg.text}`));
      if (log.children.length > 60) log.firstElementChild.remove();
      log.scrollTop = log.scrollHeight;
      break;
    }
    case 'start':
      rules = msg.rules;
      show('');
      playing = true;
      finale = false;
      clearTimeout(scoreTimer);
      $('score').hidden = true;
      dying = false;
      lastBeat = undefined;
      view.reset();
      view.ballistics(msg.speed, msg.push);
      $('black').classList.remove('on');
      $('options').close();
      $('hud').hidden = false;
      document.activeElement.blur();
      resume();
      $('caption').textContent = '';
      $('scope').hidden = true;
      break;
    case 'state':
      snapshot(msg);
      break;
    case 'down': {
      const own = msg.id === me;
      lastDown = performance.now();
      view.fall(msg, own);
      if (own) dying = true;
      if (state) state.seen = state.seen.filter((p) => p.id !== msg.id);
      audio.thud(vec(msg.position).distanceTo(view.position));
      describe(own ? 'Eliminated' : 'Target down');
      break;
    }
    case 'shot':
      if (msg.own) view.kick = 1;
      audio.shot(msg);
      break;
    case 'impact':
      view.impact(msg.point);
      if (vec(msg.point).distanceTo(view.position) < 5) audio.burst(2500, 0.18, 0.34);
      break;
    case 'hurt':
      audio.burst(1700, 0.55, 0.45);
      describe('Wounded');
      break;
    case 'minute':
      audio.minute();
      break;
    case 'results': {
      // The winning kill arrives just before the result; let the body fall before the scoreboard covers it.
      const witnessed = playing && state && performance.now() - lastDown < 500;
      finaleInput = { ...input(), forward: 0, right: 0, sprint: false, hold: false, aid: false };
      playing = false;
      finale = !!state;
      release();
      $('pause').hidden = true;
      $('black').classList.remove('on');
      audio.weather(0);
      clearTimeout(scoreTimer);
      scoreTimer = setTimeout(
        () => {
          finaleInput.aim = false;
          $('hud').hidden = true;
          $('score').hidden = false;
          score(msg, true);
        },
        witnessed ? FINALE : 0
      );
      break;
    }
  }
}
function ping() {
  pingTime = performance.now();
  send('ping');
}
function connect() {
  ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
  ws.onopen = () => {
    $('status').classList.add('online');
    $('status').textContent = 'Online';
    $('create').disabled = $('join').disabled = false;
    ping();
  };
  ws.onmessage = (e) => receive(JSON.parse(e.data));
  ws.onclose = () => {
    if (lobby) error('Disconnected from the match. Reconnecting...');
    show('home');
    $('status').classList.remove('online');
    $('status').textContent = 'Reconnecting';
    $('create').disabled = $('join').disabled = true;
    setTimeout(connect, 1700);
  };
}
function input() {
  const held = keys.has('ShiftLeft') || keys.has('ShiftRight');
  return {
    life: state?.self.life,
    forward: +keys.has('KeyW') - keys.has('KeyS'),
    right: +keys.has('KeyD') - keys.has('KeyA'),
    yaw,
    pitch,
    stance,
    aim,
    sprint: held && !aim,
    hold: held && aim,
    aid: keys.has('KeyF')
  };
}
function controls(type = 'input') {
  if (active && state?.self.alive) send(type, input());
}
function release() {
  keys.clear();
  aim = false;
  if (active) controls();
  active = false;
  if (document.pointerLockElement) document.exitPointerLock();
  if (playing) {
    $('pause').hidden = false;
    $('score').hidden = true;
  }
}
function resume() {
  active = true;
  $('pause').hidden = true;
  audio.enable();
  captureMouse();
}
async function captureMouse() {
  if (document.pointerLockElement || !$('world').requestPointerLock) return;
  try {
    await $('world').requestPointerLock();
  } catch (e) {
    // Remote starts and Escape do not always count as browser activation.
    if (e.name !== 'NotAllowedError' && e.name !== 'SecurityError' && e.name !== 'NotSupportedError')
      error(e.message);
  }
}
function bind(callsigns) {
  const shuffle = () => {
    const choices = callsigns.filter((word) => !$('name').value.startsWith(word + ' '));
    const pick = (n) => Math.floor(Math.random() * n);
    $('name').value = `${choices[pick(choices.length)]} ${1 + pick(6)}-${1 + pick(9)}`;
    localStorage.setItem('gp-name', $('name').value);
  };
  $('shuffle').onclick = shuffle;
  $('name').value = localStorage.getItem('gp-name') || '';
  if (!$('name').value || /^Ghost \d{3}$/.test($('name').value)) shuffle();
  $('create').disabled = $('join').disabled = true;
  $('create').onclick = () => {
    if (!callsign()) return;
    $('title').placeholder = `${$('name').value}'s room`;
    show('createRoom');
  };
  $('createFirst').onclick = $('create').onclick;
  $('creation').onsubmit = (e) => {
    e.preventDefault();
    send('create', { name: $('name').value, title: $('title').value, password: $('password').value });
  };
  $('join').onclick = () => {
    if (callsign()) show('browser');
  };
  $('refresh').onclick = () => send('list');
  $('unlock').onsubmit = (e) => {
    e.preventDefault();
    send('join', { name: $('name').value, id: roomId, password: $('entry').value });
  };
  document.querySelectorAll('.back').forEach((b) => (b.onclick = () => show('home')));
  document.querySelectorAll('.leave').forEach((b) => (b.onclick = () => send('leave')));
  document.querySelectorAll('.options').forEach((b) => (b.onclick = () => $('options').showModal()));
  $('done').onclick = () => $('options').close();
  for (const [key, label] of Object.entries(labels)) $('layout').add(new Option(label, key));
  const settings = (mode) =>
    send('settings', {
      rules: { mode, layout: $('layout').value, pistol: $('pistol').checked, aid: $('aid').checked }
    });
  for (const button of $('mode').children) button.onclick = () => settings(button.value);
  for (const id of ['layout', 'pistol', 'aid']) $(id).onchange = () => settings(rules.mode);
  $('chat').onsubmit = (e) => {
    e.preventDefault();
    send('chat', { text: $('message').value });
    $('message').value = '';
  };
  $('addBot').onclick = () => send('bot', { difficulty: +$('level').value });
  $('ready').onclick = () => send('ready');
  $('start').onclick = () => send('start');
  for (const id of prefs) {
    const ctrl = $(id),
      stored = localStorage.getItem(`gp-${id}`);
    const prop = ctrl.type === 'checkbox' ? 'checked' : 'value';
    if (stored !== null) ctrl[prop] = prop === 'checked' ? stored === 'true' : stored;
    ctrl.oninput = () => {
      localStorage.setItem(`gp-${id}`, ctrl[prop]);
      $('degrees').textContent = $('fov').value + '°';
      $('scope').classList.toggle('bright', $('contrast').checked);
      if (id === 'low') view.resize();
      if (id === 'volume') audio.enable();
    };
  }
  $('fov').oninput();
  $('resume').onclick = resume;
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement) {
      if (!active) document.exitPointerLock();
    } else if (active) release();
  });
  window.addEventListener('blur', () => {
    if (active) release();
  });
  document.addEventListener('mousemove', (e) => {
    if (!active || !state?.self.alive) return;
    const factor = +$('sensitivity').value * 0.00027 * (aim && !state.self.pistol ? 0.23 : 1);
    yaw = (yaw + e.movementX * factor) % (2 * Math.PI);
    pitch = clamp(pitch - e.movementY * factor, -1.48, 1.48);
  });
  document.addEventListener('contextmenu', (e) => {
    if (playing) e.preventDefault();
  });
  document.addEventListener('mousedown', (e) => {
    if (!active) return;
    if (!document.pointerLockElement) {
      captureMouse();
      audio.enable();
    }
    if (e.button === 2) {
      aim = true;
      controls();
    }
    if (e.button === 0) controls('fire');
  });
  let lastScroll = -Infinity;
  document.addEventListener(
    'wheel',
    (e) => {
      if (!active || !e.deltaY || e.ctrlKey) return;
      e.preventDefault();
      const now = performance.now();
      if (rules.pistol && now - lastScroll > 250) controls('switch');
      lastScroll = now;
    },
    { passive: false }
  );
  document.addEventListener('mouseup', (e) => {
    if (e.button === 2) {
      aim = false;
      controls();
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && playing && !$('options').open) {
      if (!e.repeat) active ? release() : resume();
      return;
    }
    if (!active) return;
    e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === 'Tab' && state) {
      score(state);
      $('score').hidden = false;
    }
    if (e.code === 'KeyC') stance = stance === 1 ? 0 : 1;
    if (e.code === 'KeyZ') stance = stance === 2 ? 0 : 2;
    if (e.code === 'ShiftLeft' && !aim) stance = 0;
    if (e.code === 'Space') {
      stance = 0;
      if (state?.self.alive && !dying && view.jump()) controls('jump');
      return;
    }
    controls(e.code === 'KeyR' ? 'reload' : e.code === 'KeyQ' ? 'switch' : 'input');
  });
  document.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    if (playing && e.code === 'Tab') $('score').hidden = true;
    controls();
  });
  addEventListener('resize', () => view.resize());
}
function frame(time) {
  requestAnimationFrame(frame);
  if (!playing && !finale && time - frameTime < (page === 'home' ? 32 : 100)) return;
  const dt = clamp((time - frameTime) * 0.001, 0, 0.2);
  frameTime = time;
  if (playing || finale) {
    if (!state) return;
    // After the round ends, keep simulating bodies from a frozen, input-free viewpoint.
    const controls = playing ? input() : finaleInput;
    if (state.self.alive && !dying) view.draw(dt, state, controls, rules, me);
    else view.dead(dt, state, controls, me);
  } else if (page) view.menu(time * 0.001, lobby?.players.length ?? 1);
}
async function boot() {
  const [response, names] = await Promise.all([fetch('/arenas'), fetch('/callsigns')]);
  if (!response.ok) throw new Error(`Map server returned ${response.status}`);
  if (!names.ok) throw new Error(`Callsign server returned ${names.status}`);
  bind(await names.json());
  maps = await response.json();
  view = new View(maps);
  connect();
  setInterval(() => controls(), 33);
  setInterval(() => {
    if (ws.readyState !== WebSocket.OPEN) return;
    ping();
    if (page === 'browser') send('list');
  }, 4000);
  requestAnimationFrame(frame);
}
boot().catch((e) =>
  error(`Could not load Ghost Protocol. Check your connection and WebGL 2 support. ${e.message}`, true)
);
