const caption = document.getElementById('caption');
let clearCaption;

export function describe(text) {
  if (!document.getElementById('captions').checked) return;
  clearTimeout(clearCaption);
  caption.textContent = text;
  clearCaption = setTimeout(() => (caption.textContent = ''), 1400);
}

export class Sound {
  enable() {
    if (!this.ctx) {
      const ctx = (this.ctx = new AudioContext());
      this.master = ctx.createGain();
      this.master.connect(ctx.destination);
      this.buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const samples = this.buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      const bed = ctx.createBufferSource();
      bed.buffer = this.buffer;
      bed.loop = true;
      this.rain = ctx.createGain();
      this.rain.gain.value = 0;
      bed.connect(this.rain).connect(this.master);
      bed.start();
    }
    this.master.gain.value = Number(document.getElementById('volume').value) / 100;
    this.ctx.resume();
  }
  weather(amount) {
    if (this.rain) this.rain.gain.setTargetAtTime(amount * 0.06, this.ctx.currentTime, 0.32);
  }
  burst(freq, duration, volume, pan = 0, delay = 0) {
    const c = this.ctx;
    if (!c) return;
    const source = c.createBufferSource(),
      filter = c.createBiquadFilter(),
      gain = c.createGain();
    source.buffer = this.buffer;
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const start = c.currentTime + delay;
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    const stereo = c.createStereoPanner();
    stereo.pan.value = pan;
    source.connect(filter).connect(gain).connect(stereo).connect(this.master);
    source.start(start, Math.random() * 0.5, duration);
  }
  shot({ pistol, own, distance, pan, passing }) {
    const volume = own ? 1.3 : Math.min(0.9, 16 / (distance + 3));
    const delay = distance / 340;
    if (passing) this.burst(8700, 0.078, 0.62, pan);
    this.burst(7400, 0.1, volume, pan, delay);
    this.burst(pistol ? 580 : 235, pistol ? 0.42 : 1, volume * 2, pan, delay);
    for (let i = 1; i <= 3; i++) this.burst(900, 0.45, (volume * 0.35) / i, -pan, delay + i * 0.14);
    if (own && !pistol) {
      this.burst(3100, 0.1, 0.33, 0, 0.52);
      this.burst(1450, 0.17, 0.44, 0, 0.78);
    }
    describe(own ? 'Shot' : passing ? 'Passing crack' : distance > 35 ? 'Distant gunfire' : 'Nearby gunfire');
  }
  thud(distance) {
    this.burst(260, 0.32, Math.min(0.55, 9 / (distance + 2)));
  }
  // A two-part pulse that grows louder and quicker the more worn out the shooter is.
  heartbeat(level) {
    const c = this.ctx;
    if (!c || level < 0.35) return;
    const volume = Math.min(0.5, (level - 0.25) * 0.7);
    for (const [delay, pitch] of [
      [0, 29],
      [0.19, 24]
    ]) {
      const start = c.currentTime + delay,
        osc = c.createOscillator(),
        gain = c.createGain();
      osc.frequency.setValueAtTime(pitch, start);
      osc.frequency.exponentialRampToValueAtTime(pitch * 0.72, start + 0.17);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume * (delay ? 0.55 : 1), start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.2);
      osc.connect(gain).connect(this.master);
      osc.start(start);
      osc.stop(start + 0.21);
      // The soft overtone keeps the low pulse audible on smaller speakers.
      const overtone = c.createOscillator(),
        overtoneGain = c.createGain();
      overtone.frequency.setValueAtTime(pitch * 2, start);
      overtone.frequency.exponentialRampToValueAtTime(pitch * 1.44, start + 0.17);
      overtoneGain.gain.setValueAtTime(0.0001, start);
      overtoneGain.gain.exponentialRampToValueAtTime(volume * (delay ? 0.1 : 0.18), start + 0.025);
      overtoneGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.2);
      overtone.connect(overtoneGain).connect(this.master);
      overtone.start(start);
      overtone.stop(start + 0.21);
    }
    if (level > 0.75) describe('Heart pounding');
  }
  minute() {
    this.burst(4600, 0.25, 0.22);
    describe('One minute remaining');
    if (this.ctx && this.master.gain.value && 'speechSynthesis' in window) {
      const voice = new SpeechSynthesisUtterance('One minute remaining');
      voice.volume = this.master.gain.value;
      voice.lang = 'en';
      voice.voice =
        speechSynthesis.getVoices().find((v) => v.localService && v.lang.startsWith('en')) ?? null;
      if (voice.voice) speechSynthesis.speak(voice);
    }
  }
}
