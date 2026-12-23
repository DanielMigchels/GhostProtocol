import { View } from './view.js';
import { clamp, vec } from './world.js';
import { Sound, describe } from './sound.js';

const $ = (id) => document.getElementById(id);
const labels = {
  west: 'Small / West',
  middle: 'Small / Middle',
  east: 'Small / East',
  'west-middle': 'Medium / West + Middle',
  'middle-east': 'Medium / Middle + East',
  large: 'Large / Full map'
};
const levels = ['', 'Easy', 'Medium', 'Hard'];
const teams = ['Alpha', 'Bravo'];
const audio = new Sound();
const prefs = ['fov', 'sensitivity', 'volume', 'low', 'reduced', 'contrast', 'captions'];
const keys = new Set();
let view,
  maps,
  ws,
  me,
  lobby,
  state,
  rules,
  page = 'home',
  playing = false,
  active = false;
let yaw = 0,
  pitch = 0,
  stance = 0,
  aim = false,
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
    state = null;
    release();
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
  if (!$('unlock').hidden && !list.some((room) => room.id === roomId && room.phase === 'lobby' && room.count < 12)) {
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
    btn.lastElementChild.textContent =
      `${mode} · ${labels[r.layout]} · ${r.pistol ? 'Pistol' : 'Rifles only'} · Aim aid ${r.aid ? 'on' : 'off'} · ${latency} ms · ${room.phase}`;
    btn.disabled = room.phase !== 'lobby' || room.count >= 12;
  }
  for (const stale of previous.values()) stale.remove();
}
function preview(layout) {
  const c = $('preview'),
    ctx = c.getContext('2d'),
    map = maps[layout];
  ctx.fillStyle = '#19221e';
  ctx.fillRect(0, 0, c.width, c.height);
  const width = map.right - map.left;
  ctx.fillStyle = '#425044';
  ctx.fillRect(5, 6, 410, 112);
  for (const b of map.blocks) {
    ctx.fillStyle = b.kind === 'container' ? '#d6a16b' : '#9b9c83';
    ctx.fillRect(
      5 + ((b.x - b.w / 2 - map.left) * 410) / width,
      6 + (b.z - b.d / 2 + 50) * 1.12,
      (b.w * 410) / width,
      b.d * 1.12
    );
  }
  for (const p of map.spawns) {
    ctx.fillStyle = p.z > 0 ? '#92e1c7' : '#f4b461';
    ctx.fillRect(2 + ((p.x - map.left) * 410) / width, 3 + (p.z + 50) * 1.12, 6, 6);
  }
}
function renderLobby(data) {
  lobby = data;
  show('lobby');
  rules = data.rules;
  const host = me === data.host;
  $('roomTitle').textContent = data.title;
  $('roomInfo').textContent =
    `${data.locked ? 'Protected' : 'Open'} · ${data.players.length}/12 · ${host ? 'Host' : 'Guest'}`;
  for (const id of ['mode', 'layout', 'pistol', 'aid']) {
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
  const line = (name, side, stats) => {
    const row = element('div', '', 'person');
    row.append(element('span', name), element('span', side), element('strong', stats));
    $('scores').append(row);
  };
  line('Callsign', tdm ? 'Team' : '', 'Kills / Deaths');
  for (const p of [...data.players].sort((a, b) => b.kills - a.kills))
    line(p.name, tdm ? teams[p.team] : '', `${p.kills} / ${p.deaths}`);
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
    keys.clear();
  }
  state = msg;
  view.snapshot(state, spawn);
  $('black').hidden = s.alive;
  $('ammo').textContent = String(s.ammo).padStart(2, '0');
  $('ammo').classList.toggle('loading', s.reload > 0);
  $('ammo').hidden = !s.alive;
  $('hud').classList.toggle('wounded', s.wounded);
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
      $('options').close();
      $('pauseTitle').textContent = 'Ready to play';
      $('pause').hidden = $('hud').hidden = false;
      $('caption').textContent = '';
      $('scope').hidden = true;
      break;
    case 'state':
      snapshot(msg);
      break;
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
    case 'results':
      playing = false;
      release();
      $('pause').hidden = $('hud').hidden = true;
      $('score').hidden = false;
      score(msg, true);
      audio.weather(0);
      break;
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
    $('pauseTitle').textContent = 'Match in progress';
    $('pause').hidden = false;
    $('score').hidden = true;
  }
}
function bind() {
  $('name').value = localStorage.getItem('gp-name') || `Ghost ${Math.floor(100 + Math.random() * 900)}`;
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
  for (const id of ['mode', 'layout', 'pistol', 'aid'])
    $(id).onchange = () =>
      send('settings', {
        rules: {
          mode: $('mode').value,
          layout: $('layout').value,
          pistol: $('pistol').checked,
          aid: $('aid').checked
        }
      });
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
  $('resume').onclick = async () => {
    audio.enable();
    try {
      await $('world').requestPointerLock();
    } catch {
      error('Mouse capture failed. Click Enter match again, or open the game in a desktop browser.');
    }
  };
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement === $('world') && playing) {
      active = true;
      $('pause').hidden = true;
    } else release();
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
    if (e.button === 2) {
      aim = true;
      controls();
    }
    if (e.button === 0) controls('fire');
  });
  document.addEventListener('mouseup', (e) => {
    if (e.button === 2) {
      aim = false;
      controls();
    }
  });
  document.addEventListener('keydown', (e) => {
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
  if (!playing && time - frameTime < (page === 'home' ? 32 : 100)) return;
  const dt = clamp((time - frameTime) * 0.001, 0, 0.2);
  frameTime = time;
  if (playing) {
    if (state?.self.alive) view.draw(dt, state, input(), rules, me);
  } else if (page) view.menu(time * 0.001, lobby?.players.length ?? 1);
}
async function boot() {
  bind();
  const response = await fetch('/arenas');
  if (!response.ok) throw new Error(`Map server returned ${response.status}`);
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
