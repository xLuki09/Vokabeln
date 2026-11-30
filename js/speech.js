// Französische Sprachausgabe über die Web Speech API
let voice = null;
let checked = false;

function pickVoice() {
  if (!('speechSynthesis' in window)) return null;
  const voices = speechSynthesis.getVoices();
  if (!voices.length) return null;
  checked = true;
  const fr = voices.filter((v) => /^fr/i.test(v.lang));
  voice = fr.find((v) => /fr[-_]FR/i.test(v.lang) && v.localService)
    || fr.find((v) => /fr[-_]FR/i.test(v.lang))
    || fr[0] || null;
  return voice;
}

if ('speechSynthesis' in window) {
  pickVoice();
  speechSynthesis.addEventListener?.('voiceschanged', pickVoice);
}

export function hasSpeech() {
  return 'speechSynthesis' in window;
}

/** Liest Text vor. Gibt false zurück, wenn keine französische Stimme da ist. */
export function speak(text) {
  if (!hasSpeech()) return false;
  if (!voice) pickVoice();
  if (!voice && checked) return false;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'fr-FR';
  if (voice) u.voice = voice;
  u.rate = 0.9;
  speechSynthesis.speak(u);
  return true;
}
