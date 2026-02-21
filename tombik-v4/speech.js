/**
 * TOMBİK v4.0 - Speech Engine
 * Web Speech API: TTS (Text-to-Speech) + STT (Speech-to-Text)
 * Kadın/Erkek ses, hız, pitch ayarları
 */

class TombikSpeech {
    constructor() {
        this.synth = window.speechSynthesis;
        this.recognition = null;
        this.isListening = false;
        this.isSpeaking = false;

        // Callbacks
        this.onSpeechResult = null;
        this.updateUI = null;

        // Default settings
        this.rate = 1.0;
        this.pitch = 1.0;
        this.voiceGender = 'female'; // 'male' or 'female'
        this.selectedVoice = null;

        this.voices = [];
        this.loadVoices();
    }

    loadVoices() {
        const loadFn = () => {
            this.voices = this.synth.getVoices();
            this.selectVoiceByGender(this.voiceGender);
        };

        loadFn();
        if (this.synth.onvoiceschanged !== undefined) {
            this.synth.onvoiceschanged = loadFn;
        }
    }

    selectVoiceByGender(gender) {
        this.voiceGender = gender;
        const trVoices = this.voices.filter(v => v.lang.startsWith('tr'));

        if (gender === 'female') {
            // Prefer female Turkish voice
            this.selectedVoice =
                trVoices.find(v => /kadın|female|filiz|yelda/i.test(v.name)) ||
                trVoices.find(v => !/erkek|male/i.test(v.name)) ||
                trVoices[0] ||
                this.voices.find(v => /female|kadın/i.test(v.name)) ||
                null;
        } else {
            // Prefer male Turkish voice
            this.selectedVoice =
                trVoices.find(v => /erkek|male|mehmet|ahmet/i.test(v.name)) ||
                trVoices.find(v => !/kadın|female/i.test(v.name)) ||
                trVoices[0] ||
                this.voices.find(v => /male|erkek/i.test(v.name)) ||
                null;
        }
    }

    applySettings(settings) {
        if (settings.speechRate !== undefined) this.rate = parseFloat(settings.speechRate);
        if (settings.speechPitch !== undefined) this.pitch = parseFloat(settings.speechPitch);
        if (settings.voiceGender !== undefined) {
            this.voiceGender = settings.voiceGender;
            this.selectVoiceByGender(this.voiceGender);
        }
    }

    speak(text) {
        if (!this.synth || !text) return;

        // Cancel any ongoing speech
        this.synth.cancel();

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'tr-TR';
        utterance.rate = this.rate;
        utterance.pitch = this.pitch;

        if (this.selectedVoice) {
            utterance.voice = this.selectedVoice;
        }

        utterance.onstart = () => {
            this.isSpeaking = true;
            if (this.updateUI) this.updateUI('speaking');
        };

        utterance.onend = () => {
            this.isSpeaking = false;
            if (this.updateUI) this.updateUI('idle');
        };

        utterance.onerror = () => {
            this.isSpeaking = false;
            if (this.updateUI) this.updateUI('idle');
        };

        this.synth.speak(utterance);
    }

    startListening() {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            alert('Ses tanıma bu tarayıcıda desteklenmiyor. Chrome veya Edge kullanın.');
            return;
        }

        if (this.isListening) return;

        this.recognition = new SpeechRecognition();
        this.recognition.lang = 'tr-TR';
        this.recognition.continuous = false;
        this.recognition.interimResults = false;
        this.recognition.maxAlternatives = 1;

        this.recognition.onstart = () => {
            this.isListening = true;
            if (this.updateUI) this.updateUI('listening');
        };

        this.recognition.onresult = (event) => {
            const text = event.results[0][0].transcript;
            if (text && this.onSpeechResult) {
                this.onSpeechResult(text);
            }
        };

        this.recognition.onerror = (event) => {
            console.error('Speech error:', event.error);
            this.isListening = false;
            if (this.updateUI) this.updateUI('idle');
        };

        this.recognition.onend = () => {
            this.isListening = false;
            if (this.updateUI) this.updateUI('idle');
        };

        try {
            this.recognition.start();
        } catch (e) {
            console.error('Recognition start error:', e);
        }
    }

    stopListening() {
        if (this.recognition && this.isListening) {
            this.recognition.stop();
            this.isListening = false;
        }
    }

    stop() {
        this.synth.cancel();
        this.stopListening();
        this.isSpeaking = false;
    }
}

// Create global instance
window.tombikSpeech = new TombikSpeech();
