(() => {
  'use strict';
  const host = window;
  const clips = new Map();
  function setBank(rows) {
    clips.clear();
    if (typeof host.Audio !== 'function' || !new Audio().canPlayType('audio/mpeg')) return;
    for (const {id,c} of rows) {
      if (/^[A-Z0-9]+-[0-9]+$/.test(id)) clips.set(c, './audio/' + id.split('-')[0] + '/' + id + '.mp3');
    }
  }
  let synth, Utterance;
  try {
    synth = host.speechSynthesis;
    Utterance = host.SpeechSynthesisUtterance;
  } catch { /* Restricted frames can block speech synthesis. */ }
  const supported = Boolean(synth && typeof synth.getVoices === 'function' &&
    typeof synth.speak === 'function' && typeof synth.cancel === 'function' &&
    typeof Utterance === 'function');
  const loadingUntil = Date.now() + 2200;
  const preferred = ['en-gb', 'en-sg', 'en-us', 'en-au', 'en-nz'];
  const locale = voice => String(voice.lang || '').toLowerCase().replace(/_/g, '-');
  function rank(voice) {
    const i = preferred.indexOf(locale(voice));
    return (voice.localService ? 0 : 20) + (i < 0 ? preferred.length : i);
  }
  function englishVoice() {
    if (!supported) return null;
    try {
      return Array.from(synth.getVoices())
        .filter(voice => /^en(?:-|$)/.test(locale(voice)) && (voice.localService !== false || navigator.onLine !== false))
        .sort((a, b) => rank(a) - rank(b))[0] || null;
    } catch { return null; }
  }
  // Trigger asynchronous voice enumeration immediately. A click during this
  // short window waits for an English voice instead of using the system default.
  englishVoice();
  const hasVoice = () => !!englishVoice();
  const available = () => clips.size>0 || hasVoice();
  let active = null;
  function detach(job) {
    const audio = job.audio;
    if (!audio) return;
    job.audio = audio.onplaying = audio.onended = audio.onerror = null;
    try {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    } catch { /* Unloading is optional on older players. */ }
  }
  function release(job, cancel) {
    if (!job || active !== job) return;
    active = null;
    clearTimeout(job.timer);
    detach(job);
    if (cancel && job.utterance) {
      try { synth.cancel(); } catch { /* The engine may already be gone. */ }
    }
  }
  function stop() { release(active, true); }
  function play(text, { slow = false, onStart = () => {}, onEnd = () => {}, onError = () => {} } = {}) {
    stop();
    const phrase = String(text ?? '').trim();
    if (!phrase) { onError('empty-text'); return; }
    const job = active = {};
    function fail(reason) {
      if (active !== job) return;
      release(job, true);
      onError(reason);
    }
    function started() {
      if (active !== job || job.started) return;
      job.started = true;
      clearTimeout(job.timer);
      job.timer = setTimeout(() => fail('playback-timeout'), 6500 + phrase.length * (slow ? 200 : 140));
      onStart();
    }
    function ended() {
      if (active !== job) return;
      release(job, false);
      onEnd();
    }
    function begin() {
      if (active !== job) return;
      if (!supported) return fail('unsupported');
      const voice = englishVoice();
      if (!voice) {
        if (Date.now() < loadingUntil) job.timer = setTimeout(begin, 80);
        else fail('no-english-voice');
        return;
      }
      try {
        const utterance = job.utterance = new Utterance(phrase);
        utterance.voice = voice;
        utterance.lang = voice.lang.replace(/_/g, '-');
        utterance.rate = slow ? 0.72 : 0.96;
        utterance.onstart = started;
        utterance.onend = ended;
        utterance.onerror = event => fail(event?.error || 'synthesis-failed');
        job.timer = setTimeout(() => fail('start-timeout'), 5500);
        if (synth.paused && typeof synth.resume === 'function') synth.resume();
        synth.speak(utterance);
      } catch { fail('synthesis-failed'); }
    }
    if (!clips.has(phrase)) return begin();
    function fallback() {
      if (active !== job || job.fallback) return;
      job.fallback = true;
      clearTimeout(job.timer);
      detach(job);
      if (job.started || !supported) fail('audio-failed');
      else begin();
    }
    try {
      const audio = job.audio = new Audio();
      audio.onplaying = started;
      audio.onended = ended;
      audio.onerror = fallback;
      audio.src = clips.get(phrase);
      audio.preservesPitch = true;
      audio.defaultPlaybackRate = audio.playbackRate = slow ? 0.76 : 1;
      job.timer = setTimeout(fallback, 5000);
      audio.play()?.catch(fallback);
    } catch { fallback(); }
  }
  host.studyVoice = { setBank, available, hasVoice, play, stop };
  host.addEventListener('pagehide', stop);
})();
