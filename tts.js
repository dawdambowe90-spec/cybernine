// ==========================================
// CYBERNINE — TEXT TO SPEECH SERVICE
// ==========================================

export class TTSService {
  constructor() {
    this.synth = window.speechSynthesis;
    this.voice = null;
    this.isSupported = 'speechSynthesis' in window;
    
    if (this.isSupported) {
      // Load voices
      this.loadVoices();
      if (speechSynthesis.onvoiceschanged !== undefined) {
        speechSynthesis.onvoiceschanged = () => this.loadVoices();
      }
    }
  }

  loadVoices() {
    const voices = this.synth.getVoices();
    // Prefer high-quality English voices
    this.voice = voices.find(v => v.name.includes('Google US English') || v.name.includes('Microsoft David')) || 
                 voices.find(v => v.lang.startsWith('en')) || 
                 voices[0];
  }

  speak(text) {
    if (!this.isSupported) return;

    // Cancel current speech
    this.stop();

    const utterance = new SpeechSynthesisUtterance(text);
    if (this.voice) {
      utterance.voice = this.voice;
    }
    
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    
    this.synth.speak(utterance);
  }

  stop() {
    if (this.isSupported && this.synth.speaking) {
      this.synth.cancel();
    }
  }

  toggle(text) {
    if (this.synth.speaking) {
      this.stop();
    } else {
      this.speak(text);
    }
  }
}
