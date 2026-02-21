/**
 * TOMBİK v4.0 - Settings
 */

(function () {
    // Auth check
    if (!localStorage.getItem('tombik_current_user')) {
        window.location.href = 'login.html';
        return;
    }

    // Load settings
    const settings = loadSettings();
    applySettingsToUI(settings);
    applyTheme(settings.theme || 'dark');

    function loadSettings() {
        try { return JSON.parse(localStorage.getItem('tombik_settings') || '{}'); }
        catch { return {}; }
    }

    function saveSettings(s) {
        localStorage.setItem('tombik_settings', JSON.stringify(s));
    }

    function applySettingsToUI(s) {
        // Rate
        const rateSlider = document.getElementById('speechRate');
        const rateValue = document.getElementById('rateValue');
        if (rateSlider) {
            rateSlider.value = s.speechRate || 1;
            rateValue.textContent = (s.speechRate || 1) + 'x';
        }

        // Pitch
        const pitchSlider = document.getElementById('speechPitch');
        const pitchValue = document.getElementById('pitchValue');
        if (pitchSlider) {
            pitchSlider.value = s.speechPitch || 1;
            pitchValue.textContent = s.speechPitch || 1;
        }

        // Voice gender
        const gender = s.voiceGender || 'female';
        document.getElementById('voiceFemale')?.classList.toggle('active', gender === 'female');
        document.getElementById('voiceMale')?.classList.toggle('active', gender === 'male');

        // Theme
        const theme = s.theme || 'dark';
        document.getElementById('themeDark')?.classList.toggle('active', theme === 'dark');
        document.getElementById('themeLight')?.classList.toggle('active', theme === 'light');
    }

    // Rate slider
    document.getElementById('speechRate')?.addEventListener('input', function () {
        const val = parseFloat(this.value);
        document.getElementById('rateValue').textContent = val.toFixed(1) + 'x';
        const s = loadSettings();
        s.speechRate = val;
        saveSettings(s);
    });

    // Pitch slider
    document.getElementById('speechPitch')?.addEventListener('input', function () {
        const val = parseFloat(this.value);
        document.getElementById('pitchValue').textContent = val.toFixed(1);
        const s = loadSettings();
        s.speechPitch = val;
        saveSettings(s);
    });

    // Voice gender
    window.selectVoice = function (gender) {
        document.getElementById('voiceFemale')?.classList.toggle('active', gender === 'female');
        document.getElementById('voiceMale')?.classList.toggle('active', gender === 'male');
        const s = loadSettings();
        s.voiceGender = gender;
        saveSettings(s);
    };

    // Theme
    window.selectTheme = function (theme) {
        document.getElementById('themeDark')?.classList.toggle('active', theme === 'dark');
        document.getElementById('themeLight')?.classList.toggle('active', theme === 'light');
        const s = loadSettings();
        s.theme = theme;
        saveSettings(s);
        applyTheme(theme);
    };

    function applyTheme(theme) {
        document.body.classList.toggle('light-theme', theme === 'light');
    }

    // Test voice
    window.testVoice = function () {
        if (!window.speechSynthesis) {
            alert('Bu tarayıcı ses sentezini desteklemiyor.');
            return;
        }

        window.speechSynthesis.cancel();
        const s = loadSettings();
        const utterance = new SpeechSynthesisUtterance('Merhaba! Ben TOMBİK, senin sesli asistanınım.');
        utterance.lang = 'tr-TR';
        utterance.rate = parseFloat(s.speechRate || 1);
        utterance.pitch = parseFloat(s.speechPitch || 1);

        // Try to find matching voice
        const voices = window.speechSynthesis.getVoices();
        const gender = s.voiceGender || 'female';
        const trVoices = voices.filter(v => v.lang.startsWith('tr'));

        if (gender === 'female') {
            utterance.voice = trVoices.find(v => /kadın|female|filiz/i.test(v.name)) || trVoices[0] || null;
        } else {
            utterance.voice = trVoices.find(v => /erkek|male|mehmet/i.test(v.name)) || trVoices[0] || null;
        }

        window.speechSynthesis.speak(utterance);
    };
})();
