// TTS — Audio-first (Youdao dictvoice, works in China). Web Speech as fallback.

let _currentAudio: HTMLAudioElement | null = null;

export function speak(text: string, _rate = 0.9) {
  if (typeof window === "undefined") return;

  // Clean up previous audio element so it doesn't interfere
  if (_currentAudio) {
    _currentAudio.pause();
    _currentAudio.removeAttribute("src");
    _currentAudio.load();
    _currentAudio = null;
  }

  const url = `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(text)}&type=1`;
  const audio = new Audio(url);
  audio.volume = 1;
  _currentAudio = audio;

  audio.onended = () => {
    _currentAudio = null;
  };
  audio.onerror = () => {
    _currentAudio = null;
    // Fallback to Web Speech API
    _tryWebSpeech(text, _rate);
  };

  const promise = audio.play();
  if (promise) {
    promise.catch(() => {
      _currentAudio = null;
      _tryWebSpeech(text, _rate);
    });
  }
}

function _tryWebSpeech(text: string, rate: number) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const voices = speechSynthesis.getVoices();
  const englishVoice = voices.find((v) => v.lang.startsWith("en"));
  if (!englishVoice) return;
  const u = new SpeechSynthesisUtterance(text);
  u.voice = englishVoice;
  u.lang = "en-US";
  u.rate = rate;
  u.volume = 1;
  speechSynthesis.speak(u);
}
