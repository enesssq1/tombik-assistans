/**
 * TOMBİK v4.0 - Ana Uygulama
 * Auth, komutlar, fotoğraf, PWA, ağız animasyonu, tema, tarayıcı uyumluluğu
 */

class TombikApp {
    constructor() {
        this.messages = [];
        this.vocabulary = this.loadVocabulary();
        this.photos = this.loadPhotos();
        this.settings = this.loadSettings();
        this.currentUser = localStorage.getItem('tombik_current_user');
        this.sessionId = Date.now();
        this.deferredInstallPrompt = null;

        // Auth check
        if (!this.currentUser) {
            window.location.href = 'login.html';
            return;
        }

        // Browser compatibility check
        this.checkBrowserCompat();

        // Apply theme
        this.applyTheme();

        // DOM elements
        this.chatMessages = document.getElementById('chatMessages');
        this.messageInput = document.getElementById('messageInput');
        this.sendBtn = document.getElementById('sendBtn');
        this.micBtn = document.getElementById('micBtn');
        this.robotFace = document.getElementById('robotFace');
        this.statusIndicator = document.getElementById('statusIndicator');
        this.listeningOverlay = document.getElementById('listeningOverlay');
        this.stopListeningBtn = document.getElementById('stopListeningBtn');
        this.downloadBtn = document.getElementById('downloadBtn');
        this.downloadModal = document.getElementById('downloadModal');
        this.installPwaBtn = document.getElementById('installPwaBtn');
        this.copyLinkBtn = document.getElementById('copyLinkBtn');
        this.closeDownloadModal = document.getElementById('closeDownloadModal');
        this.photoViewer = document.getElementById('photoViewer');
        this.photoViewerImg = document.getElementById('photoViewerImg');
        this.logoutBtn = document.getElementById('logoutBtn');

        this.init();
    }

    init() {
        this.bindEvents();
        this.setupSpeech();
        this.setupRobotEyes();
        this.registerServiceWorker();
        this.checkInstallPrompt();
        this.checkUnreadMessages();
        // Check unread every 5 seconds
        setInterval(() => this.checkUnreadMessages(), 5000);
    }

    // ========== Browser Compatibility ==========
    checkBrowserCompat() {
        const ua = navigator.userAgent.toLowerCase();
        const isInApp =
            ua.includes('instagram') ||
            ua.includes('fban') ||
            ua.includes('fbav') ||
            ua.includes('line/') ||
            ua.includes('snapchat') ||
            ua.includes('twitter') ||
            (ua.includes('wv') && ua.includes('android'));

        if (isInApp) {
            const warning = document.getElementById('browserWarning');
            const appContainer = document.getElementById('appContainer');
            const openBtn = document.getElementById('openChromeBtn');

            if (warning) warning.style.display = 'flex';
            if (appContainer) appContainer.style.display = 'none';

            if (openBtn) {
                const currentUrl = window.location.href;
                if (ua.includes('android')) {
                    openBtn.href = `intent://${currentUrl.replace(/https?:\/\//, '')}#Intent;scheme=https;package=com.android.chrome;end`;
                } else {
                    openBtn.href = currentUrl;
                    openBtn.target = '_blank';
                }
            }
        }
    }

    // ========== Theme ==========
    applyTheme() {
        const theme = this.settings.theme || 'dark';
        document.body.classList.toggle('light-theme', theme === 'light');
    }

    // ========== Events ==========
    bindEvents() {
        this.sendBtn?.addEventListener('click', () => this.sendMessage());
        this.messageInput?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.sendMessage();
        });

        this.micBtn?.addEventListener('click', () => this.toggleListening());
        this.stopListeningBtn?.addEventListener('click', () => this.stopListening());
        this.robotFace?.addEventListener('click', () => this.robotReaction());

        // Download
        this.downloadBtn?.addEventListener('click', () => this.openDownloadModal());
        this.closeDownloadModal?.addEventListener('click', () => this.closeDownloadModalFn());
        this.installPwaBtn?.addEventListener('click', () => this.installApp());
        this.copyLinkBtn?.addEventListener('click', () => this.copyLink());
        this.downloadModal?.addEventListener('click', (e) => {
            if (e.target === this.downloadModal) this.closeDownloadModalFn();
        });

        // Photo viewer
        this.photoViewer?.addEventListener('click', () => {
            this.photoViewer.classList.remove('active');
        });

        // Logout
        this.logoutBtn?.addEventListener('click', () => {
            localStorage.removeItem('tombik_current_user');
            window.location.href = 'login.html';
        });

        // ========== Admin Panel ==========
        this.bindAdminEvents();
    }

    // ========== Speech ==========
    setupSpeech() {
        if (!window.tombikSpeech) return;
        window.tombikSpeech.applySettings(this.settings);

        window.tombikSpeech.onSpeechResult = (text) => {
            this.handleUserInput(text, true);
        };

        window.tombikSpeech.updateUI = (state) => {
            this.updateRobotState(state);
        };
    }

    // ========== Robot Eyes ==========
    setupRobotEyes() {
        const handleMove = (x, y) => {
            const eyes = document.querySelectorAll('.eye');
            eyes.forEach((eye) => {
                const rect = eye.getBoundingClientRect();
                const eyeCenterX = rect.left + rect.width / 2;
                const eyeCenterY = rect.top + rect.height / 2;
                const angle = Math.atan2(y - eyeCenterY, x - eyeCenterX);
                const distance = Math.min(6, Math.hypot(x - eyeCenterX, y - eyeCenterY) / 20);
                const pupil = eye.querySelector('.pupil');
                if (pupil) {
                    pupil.style.transform = `translate(${Math.cos(angle) * distance}px, ${Math.sin(angle) * distance}px)`;
                }
            });
        };

        document.addEventListener('mousemove', (e) => handleMove(e.clientX, e.clientY));
        document.addEventListener('touchmove', (e) => {
            if (e.touches[0]) handleMove(e.touches[0].clientX, e.touches[0].clientY);
        });
    }

    // ========== Robot Reaction ==========
    robotReaction() {
        this.createSparkle();
        this.robotFace?.classList.add('excited');
        setTimeout(() => this.robotFace?.classList.remove('excited'), 500);

        const msgs = ['Buradayım!', 'Merhaba!', 'Dinliyorum!', 'Efendim!', 'Buyur!', 'Ne yapayım?', 'Hazırım!'];
        if (window.tombikSpeech) {
            window.tombikSpeech.speak(msgs[Math.floor(Math.random() * msgs.length)]);
        }
    }

    createSparkle() {
        if (!this.robotFace) return;
        for (let i = 0; i < 8; i++) {
            const sparkle = document.createElement('div');
            sparkle.className = 'sparkle';
            sparkle.style.left = `${Math.random() * 100}%`;
            sparkle.style.top = `${Math.random() * 100}%`;
            sparkle.style.animationDelay = `${Math.random() * 0.3}s`;
            this.robotFace.appendChild(sparkle);
            setTimeout(() => sparkle.remove(), 1000);
        }
    }

    // ========== Messages ==========
    sendMessage() {
        const text = this.messageInput?.value.trim();
        if (!text) return;
        this.handleUserInput(text, false);
        if (this.messageInput) this.messageInput.value = '';
    }

    handleUserInput(text, isVoice) {
        this.addMessage(text, 'user');
        this.updateRobotState('thinking');

        setTimeout(() => {
            const response = this.generateResponse(text);

            if (response.type === 'command') {
                this.executeCommand(response.cmd, response.param, text);
            } else if (response.type === 'photo') {
                this.showPhoto(response.photoName, response.photoData);
            } else {
                this.addMessage(response.text, 'bot');
                if (window.tombikSpeech) {
                    window.tombikSpeech.speak(this.removeEmojis(response.text));
                }
            }
        }, 300 + Math.random() * 400);
    }

    removeEmojis(text) {
        // Strip all emoji characters so TTS doesn't try to read them
        return text.replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{20E3}]/gu, '').replace(/\s{2,}/g, ' ').trim();
    }

    // ========== Response Generation ==========
    generateResponse(userInput) {
        const input = userInput.toLowerCase().trim();

        // 1. Photo requests
        const photoResponse = this.checkPhotoRequest(input);
        if (photoResponse) return photoResponse;

        // 2. Smart system responses
        const smartResponse = this.getSmartResponse(input);
        if (smartResponse) return smartResponse;

        // 3. User vocabulary (admin entries)
        for (const item of this.vocabulary) {
            const triggers = item.trigger.toLowerCase().split(',').map(t => t.trim());
            for (const trigger of triggers) {
                if (trigger && (input.includes(trigger) || trigger.includes(input))) {
                    const responseText = item.response;
                    if (responseText.startsWith('[CMD:')) {
                        const cmdMatch = responseText.match(/\[CMD:(\w+)(?::(.+))?\]/);
                        if (cmdMatch) {
                            return { type: 'command', cmd: cmdMatch[1].toLowerCase(), param: cmdMatch[2] || '' };
                        }
                    }
                    const responses = responseText.split('\n').filter(r => r.trim());
                    return { type: 'text', text: responses[Math.floor(Math.random() * responses.length)] };
                }
            }
        }

        // 4. Default responses
        return { type: 'text', text: this.getDefaultResponse(input) };
    }

    checkPhotoRequest(input) {
        const photoKeywords = ['at', 'gönder', 'göster', 'fotoğrafı', 'fotoğrafını', 'resmini', 'resmi'];
        for (const photo of this.photos) {
            const photoName = photo.name.toLowerCase();
            if (input.includes(photoName)) {
                const hasKeyword = photoKeywords.some(kw => input.includes(kw));
                if (hasKeyword || input === photoName) {
                    return { type: 'photo', photoName: photo.name, photoData: photo.data };
                }
            }
        }
        return null;
    }

    showPhoto(name, url) {
        this.addMessage(`İşte ${name} fotoğrafı! 📸`, 'bot', url);
        if (window.tombikSpeech) window.tombikSpeech.speak(`İşte ${name} fotoğrafı`);
    }

    getSmartResponse(input) {
        const now = new Date();

        // Time
        if (input.includes('saat kaç') || input.includes('saat kac')) {
            const h = now.getHours().toString().padStart(2, '0');
            const m = now.getMinutes().toString().padStart(2, '0');
            return { type: 'text', text: `Saat ${h}:${m} ⏰` };
        }

        // Date
        if (input.includes('tarih') || (input.includes('bugün') && input.includes('kaç'))) {
            return { type: 'text', text: `Bugün ${now.toLocaleDateString('tr-TR', { year: 'numeric', month: 'long', day: 'numeric' })} 📅` };
        }

        // Day
        if (input.includes('hangi gün') || input.includes('hangi gun') || input.includes('bugün ne') || input.includes('günlerden ne')) {
            const days = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
            return { type: 'text', text: `Bugün ${days[now.getDay()]} 📅` };
        }

        // Math
        const mathMatch = input.match(/(\d+)\s*([\+\-\*\/x×])\s*(\d+)/);
        if (mathMatch) {
            const a = parseInt(mathMatch[1]), op = mathMatch[2], b = parseInt(mathMatch[3]);
            let result;
            switch (op) {
                case '+': result = a + b; break;
                case '-': result = a - b; break;
                case '*': case 'x': case '×': result = a * b; break;
                case '/': result = b !== 0 ? (a / b).toFixed(2) : 'sıfıra bölünemez'; break;
            }
            return { type: 'text', text: `${a} ${op} ${b} = ${result} 🔢` };
        }

        // Random number
        if (input.includes('rastgele') && input.includes('sayı')) {
            return { type: 'text', text: `Rastgele sayı: ${Math.floor(Math.random() * 100) + 1} 🎯` };
        }

        // Coin flip
        if ((input.includes('yazı') || input.includes('yazi')) && input.includes('tura')) {
            return { type: 'text', text: Math.random() < 0.5 ? '🪙 YAZI!' : '🪙 TURA!' };
        }

        // Dice
        if (input.includes('zar') && (input.includes('at') || input.includes('attır'))) {
            const dice = Math.floor(Math.random() * 6) + 1;
            return { type: 'text', text: `${'⚀⚁⚂⚃⚄⚅'[dice - 1] || '🎲'} Zar: ${dice}` };
        }

        // Weather
        if (input.includes('hava durumu') || input.includes('hava nasıl')) {
            return { type: 'text', text: '🌤️ Hava durumu için konum izni gerekiyor. İnternetten bakmanı öneriyorum!' };
        }

        // ===== EXPANDED COMMANDS =====

        // YouTube
        if (input.includes('youtube')) {
            if (input.includes('aç') || input.includes('ac') || input.includes('izle')) {
                let query = input.replace(/youtube|aç|ac|izle|'da|da|'de|de|şu|bu|videoyu/gi, '').trim();
                return { type: 'command', cmd: 'youtube', param: query };
            }
            if (input.includes('ara')) {
                let query = input.replace(/youtube|ara|arat|'da|da/gi, '').trim();
                return { type: 'command', cmd: 'youtube', param: query };
            }
            return { type: 'command', cmd: 'youtube', param: '' };
        }

        // Instagram
        if (input.includes('instagram')) {
            if (input.includes('mesaj')) {
                return { type: 'command', cmd: 'newtab', param: 'https://www.instagram.com/direct/inbox/' };
            }
            if (input.includes('aç') || input.includes('ac')) {
                return { type: 'command', cmd: 'newtab', param: 'https://www.instagram.com' };
            }
            return { type: 'command', cmd: 'newtab', param: 'https://www.instagram.com' };
        }

        // WhatsApp
        if (input.includes('whatsapp') || input.includes('whatsap')) {
            if (input.includes('mesaj') && input.includes('gönder')) {
                let parts = input.replace(/whatsapp|whatsap|mesaj|gönder|gonder|'a|'e|ya|ye|şu|bu/gi, '').trim();
                return { type: 'command', cmd: 'whatsapp_msg', param: parts };
            }
            if (input.includes('aç') || input.includes('ac')) {
                return { type: 'command', cmd: 'newtab', param: 'https://web.whatsapp.com' };
            }
            return { type: 'command', cmd: 'newtab', param: 'https://web.whatsapp.com' };
        }

        // Phone call
        if (input.includes('ara') && (input.includes('telefon') || input.includes('kişi'))) {
            let number = input.replace(/telefon|kişi|ara|arat|'ı|'yi|'nu|'nı|şu|bu|dan|den/gi, '').trim();
            return { type: 'command', cmd: 'phone', param: number };
        }

        // Google search
        if ((input.includes('google') && input.includes('ara')) || input.includes("google'da ara")) {
            let query = input.replace(/google|'da|da|'de|de|ara|arat/gi, '').trim();
            return { type: 'command', cmd: 'search', param: query };
        }

        // General search
        if (input.endsWith(' arat') || input.endsWith(' ara')) {
            let query = input.replace(/\s*(arat|ara)$/gi, '').trim();
            if (query.length > 2) return { type: 'command', cmd: 'search', param: query };
        }

        // Open websites
        const siteMap = {
            'google': 'https://www.google.com',
            'twitter': 'https://x.com',
            'facebook': 'https://www.facebook.com',
            'tiktok': 'https://www.tiktok.com',
            'spotify': 'https://open.spotify.com',
            'netflix': 'https://www.netflix.com',
            'wikipedia': 'https://tr.wikipedia.org',
            'gmail': 'https://mail.google.com',
            'harita': 'https://maps.google.com',
        };

        for (const [name, url] of Object.entries(siteMap)) {
            if (input.includes(name) && (input.includes('aç') || input.includes('ac'))) {
                return { type: 'command', cmd: 'newtab', param: url };
            }
        }

        // Website
        if (input.includes('sitesini aç') || input.includes('sitesini ac')) {
            let site = input.replace(/sitesini aç|sitesini ac/gi, '').trim();
            return { type: 'command', cmd: 'website', param: site };
        }

        // YouTube channel
        if (input.includes('kanalı aç') || input.includes('kanalını aç')) {
            let channel = input.replace(/kanalı aç|kanalını aç/gi, '').trim();
            return { type: 'command', cmd: 'channel', param: channel };
        }

        // Music
        if (input.includes('müzik aç') || input.includes('muzik ac') || input.includes('şarkı aç') || input.includes('sarki ac')) {
            let query = input.replace(/müzik aç|muzik ac|şarkı aç|sarki ac/gi, '').trim();
            if (query) return { type: 'command', cmd: 'youtube', param: query + ' müzik' };
            return { type: 'command', cmd: 'newtab', param: 'https://open.spotify.com' };
        }

        // New tab
        if (input.includes('yeni sekme') || input.includes('sekme aç')) {
            return { type: 'command', cmd: 'newtab', param: '' };
        }

        // Sleep
        if (input.includes('uyku') || input.includes('uyu')) {
            return { type: 'command', cmd: 'sleep', param: '' };
        }

        return null;
    }

    // ========== Command Execution ==========
    executeCommand(cmd, param, userInput) {
        switch (cmd) {
            case 'newtab': {
                const url = param || 'https://www.google.com';
                window.open(url, '_blank');
                this.addMessage(`🌐 Açılıyor: ${url.replace(/https?:\/\/(www\.)?/, '')}`, 'bot');
                if (window.tombikSpeech) window.tombikSpeech.speak('Açılıyor');
                break;
            }

            case 'search': {
                if (param) {
                    window.open(`https://www.google.com/search?q=${encodeURIComponent(param)}`, '_blank');
                    this.addMessage(`🔍 "${param}" aranıyor...`, 'bot');
                    if (window.tombikSpeech) window.tombikSpeech.speak(`${param} için arama yapıyorum`);
                } else {
                    this.addMessage('Ne aramamı istersin? 🤔', 'bot');
                    if (window.tombikSpeech) window.tombikSpeech.speak('Ne aramamı istersin?');
                }
                break;
            }

            case 'youtube': {
                if (param) {
                    window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(param)}`, '_blank');
                    this.addMessage(`▶️ YouTube'da "${param}" aranıyor...`, 'bot');
                } else {
                    window.open('https://www.youtube.com', '_blank');
                    this.addMessage('▶️ YouTube açılıyor...', 'bot');
                }
                if (window.tombikSpeech) window.tombikSpeech.speak('YouTube açılıyor');
                break;
            }

            case 'channel': {
                if (param) {
                    window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(param + ' kanal')}`, '_blank');
                    this.addMessage(`📺 "${param}" kanalı aranıyor...`, 'bot');
                    if (window.tombikSpeech) window.tombikSpeech.speak(`${param} kanalı aranıyor`);
                }
                break;
            }

            case 'website': {
                if (param) {
                    let url = param.trim();
                    if (!url.includes('.')) url += '.com';
                    if (!url.startsWith('http')) url = 'https://www.' + url;
                    window.open(url, '_blank');
                    this.addMessage(`🌐 ${url} açılıyor...`, 'bot');
                    if (window.tombikSpeech) window.tombikSpeech.speak('Site açılıyor');
                }
                break;
            }

            case 'whatsapp_msg': {
                window.open('https://web.whatsapp.com', '_blank');
                this.addMessage(`💬 WhatsApp açılıyor... Mesajını oradan gönderebilirsin!`, 'bot');
                if (window.tombikSpeech) window.tombikSpeech.speak('WhatsApp açılıyor');
                break;
            }

            case 'phone': {
                if (param) {
                    const cleanNum = param.replace(/\D/g, '');
                    if (cleanNum.length >= 10) {
                        window.open(`tel:${cleanNum}`);
                        this.addMessage(`📞 ${param} aranıyor...`, 'bot');
                        if (window.tombikSpeech) window.tombikSpeech.speak(`${param} aranıyor`);
                    } else {
                        this.addMessage(`📞 "${param}" için telefon defterinden arama yapılamıyor. Numara giriniz.`, 'bot');
                        if (window.tombikSpeech) window.tombikSpeech.speak('Lütfen bir telefon numarası girin');
                    }
                }
                break;
            }

            case 'sleep': {
                this.addMessage('😴 Uyku moduna geçiyorum. Tekrar görüşmek üzere!', 'bot');
                if (window.tombikSpeech) window.tombikSpeech.speak('Uyku moduna geçiyorum');
                break;
            }

            default:
                this.addMessage('Bu komutu henüz bilmiyorum. 🤷', 'bot');
                if (window.tombikSpeech) window.tombikSpeech.speak('Bu komutu henüz bilmiyorum');
        }
    }

    // ========== Add Message ==========
    addMessage(text, type, photoData = null) {
        if (!this.chatMessages) return;

        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${type}-message`;

        const avatar = type === 'bot' ? 'T' : '👤';
        let contentHtml = `<p>${this.escapeHtml(text)}</p>`;
        if (photoData) {
            contentHtml += `<img class="message-photo" src="${photoData}" alt="Fotoğraf" onclick="window.tombikApp.openPhotoViewer('${photoData}')">`;
        }

        messageDiv.innerHTML = `
            <div class="message-avatar">${avatar}</div>
            <div class="message-content">${contentHtml}</div>
        `;

        this.chatMessages.appendChild(messageDiv);
        this.chatMessages.scrollTop = this.chatMessages.scrollHeight;

        const message = { type, text, timestamp: Date.now(), sessionId: this.sessionId };
        this.messages.push(message);
        this.saveToHistory(message);
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    openPhotoViewer(src) {
        if (this.photoViewerImg) this.photoViewerImg.src = src;
        this.photoViewer?.classList.add('active');
    }

    saveToHistory(message) {
        try {
            // Global history
            const history = JSON.parse(localStorage.getItem('tombik_history') || '[]');
            history.push(message);
            if (history.length > 500) history.splice(0, history.length - 500);
            localStorage.setItem('tombik_history', JSON.stringify(history));

            // Per-user history (for admin panel chat view)
            if (this.currentUser) {
                const key = 'tombik_chat_' + this.currentUser;
                const userHistory = JSON.parse(localStorage.getItem(key) || '[]');
                userHistory.push(message);
                if (userHistory.length > 300) userHistory.splice(0, userHistory.length - 300);
                localStorage.setItem(key, JSON.stringify(userHistory));
            }
        } catch (e) {
            console.error('Geçmiş kaydedilemedi:', e);
        }
    }

    // ========== Default Responses ==========
    getDefaultResponse(input) {
        const responses = {
            greetings: {
                triggers: ['merhaba', 'selam', 'hey', 'günaydın', 'iyi günler', 'iyi akşamlar'],
                responses: ['Merhaba! 👋 Nasıl yardımcı olabilirim?', 'Selam! 😊 Seni görmek güzel!', 'Merhaba! Buradayım! 🤖', 'Hey! 🌟 Neler yapabileceğimi sormak ister misin?']
            },
            howAreYou: {
                triggers: ['nasılsın', 'nasilsin', 'naber', 'ne haber', 'iyi misin'],
                responses: ['İyiyim, teşekkürler! 😊 Sen nasılsın?', 'Harika! Seninle konuşmak güzel! 🌟', 'Çok iyiyim! Sana yardımcı olmaya hazırım! 💪']
            },
            name: {
                triggers: ['adın ne', 'ismin ne', 'kimsin', 'sen kimsin'],
                responses: ['Ben TOMBİK! 🤖 Senin sesli robot asistanınım!', 'Adım TOMBİK! Sana yardımcı olmak için buradayım! 💙']
            },
            thanks: {
                triggers: ['teşekkür', 'sağol', 'sagol', 'eyvallah', 'teşekkürler'],
                responses: ['Rica ederim! 😊', 'Ne demek, her zaman! 💙', 'Yardımcı olabildiysem ne mutlu! 🌟']
            },
            bye: {
                triggers: ['görüşürüz', 'hoşça kal', 'bye', 'güle güle', 'iyi geceler'],
                responses: ['Görüşürüz! Kendine iyi bak! 👋💙', 'Hoşça kal! Tekrar beklerim! 🤗', 'Güle güle! İyi günler! 🌟']
            },
            capabilities: {
                triggers: ['ne yapabilirsin', 'neler yapabilirsin', 'yeteneklerin'],
                responses: ['🤖 İşte yapabileceklerim:\n🕐 Saat ve tarih\n🔢 Matematik\n🎲 Zar at, yazı tura\n🔍 Google\'da arama\n▶️ YouTube aç/ara\n📲 Instagram, WhatsApp, Twitter\n📞 Telefon araması\n🎵 Müzik aç\n📸 Fotoğraf göster\n😂 Fıkra anlat\n💬 Sohbet et!']
            },
            joke: {
                triggers: ['fıkra', 'şaka', 'espri', 'komik', 'güldür'],
                responses: [
                    '😂 Bilgisayar neden üşümez? Çünkü Windows\'u kapatır!',
                    '😂 Robot neden terziye gitti? Düğmesi düşmüş!',
                    '😂 İnternet neden denize gitti? Sörf yapmak istedi!',
                    '😂 Programcı neden gözlük takar? Çünkü C# göremez!',
                    '😂 İki robot karşılaşmış. Biri: "Nasılsın?" Diğeri: "0 ve 1 arası gidip geliyorum!"',
                    '😂 Telefon neden psikolog aramış? Güncelleme sonrası kendini başka biri gibi hissediyor!'
                ]
            },
            help: {
                triggers: ['yardım', 'help', 'komutlar', 'nasıl kullanılır'],
                responses: ['📋 Komutlar:\n• "Saat kaç?" - Saati söylerim\n• "Bugün hangi gün?" - Günü söylerim\n• "3+5" - Hesap yaparım\n• "Zar at" - Zar atarım\n• "YouTube aç" ya da "YouTube\'da ... ara"\n• "Instagram aç" / "Instagram mesaj aç"\n• "WhatsApp aç"\n• "... ara" - Google\'da ararım\n• "Fıkra anlat"\n• "[isim] at" - Fotoğraf gösterir\n• "Müzik aç"']
            },
            love: {
                triggers: ['seni seviyorum', 'aşkım', 'canım', 'tatlım'],
                responses: ['Aww çok tatlısın! 🥰 Ben de seni seviyorum!', 'Teşekkür ederim! Sen de harikasın! 💙🤖']
            },
            compliment: {
                triggers: ['harikasın', 'süpersin', 'çok iyisin', 'bravo', 'helal'],
                responses: ['Teşekkür ederim! 🌟 Sen de harikasın!', 'Çok mutlu oldum! 😊']
            },
            bored: {
                triggers: ['sıkıldım', 'canım sıkılıyor', 'ne yapayım'],
                responses: ['🎲 Zar atalım mı? Ya da bir fıkra anlatayım?', '▶️ YouTube\'da güzel videolar izle! "YouTube aç" de!', '🎵 Müzik dinlemek ister misin?']
            },
            sad: {
                triggers: ['üzgünüm', 'mutsuzum', 'moralim bozuk'],
                responses: ['🤗 Üzülme, her şey düzelecek! Ben yanındayım!', '💙 Seni anlıyorum. İstersen konuşalım!', '🌈 Kötü günler geçer! Sen güçlüsün!']
            },
            age: {
                triggers: ['kaç yaşındasın', 'yaşın kaç', 'ne zaman doğdun'],
                responses: ['🤖 Ben bir robotum, yaşım yok! Ama her gün yenileniyorum!']
            },
            creator: {
                triggers: ['seni kim yaptı', 'yaratıcın kim'],
                responses: ['🧑‍💻 Beni harika bir geliştirici oluşturdu! Size yardımcı olmak için buradayım!']
            },
            food: {
                triggers: ['yemek', 'ne yesem', 'yemek öner'],
                responses: ['🍕 Pizza her zaman iyi! Ya da lahmacun? 🤤', '🍔 Hamburger, döner, ya da ev yemeği... Hepsi güzel!']
            },
            music: {
                triggers: ['şarkı öner', 'ne dinlesem', 'müzik öner'],
                responses: ['🎵 "Müzik aç" demen yeterli! Spotify\'ı açarım.', '🎶 YouTube\'da "müzik aç [şarkıcı]" diyerek dinle!']
            },
            question: {
                triggers: ['soru sor', 'bilgi yarışması', 'quiz'],
                responses: [
                    '🧠 Dünyanın en büyük okyanusu? (Büyük Okyanus)',
                    '🧠 Türkiye\'nin başkenti? (Ankara)',
                    '🧠 Fatih Sultan Mehmet İstanbul\'u hangi yılda fethetti? (1453)'
                ]
            }
        };

        for (const category of Object.values(responses)) {
            for (const trigger of category.triggers) {
                if (input.includes(trigger)) {
                    return category.responses[Math.floor(Math.random() * category.responses.length)];
                }
            }
        }

        return ['Anlayamadım, tekrar söyler misin? 🤔', 'Bu konuda yardımcı olamadım. "Yardım" yaz! 📋', 'Bunu bilmiyorum ama admin panelinden yeni kelimeler ekleyebilirsin! 🌟'][Math.floor(Math.random() * 3)];
    }

    // ========== Storage ==========
    loadSettings() {
        try { return JSON.parse(localStorage.getItem('tombik_settings') || '{}'); }
        catch { return {}; }
    }

    loadVocabulary() {
        try { return JSON.parse(localStorage.getItem('tombik_vocabulary') || '[]'); }
        catch { return []; }
    }

    loadPhotos() {
        try { return JSON.parse(localStorage.getItem('tombik_photos') || '[]'); }
        catch { return []; }
    }

    // ========== Robot State ==========
    updateRobotState(state) {
        this.robotFace?.classList.remove('speaking', 'thinking', 'happy');
        this.statusIndicator?.classList.remove('listening', 'speaking');
        this.micBtn?.classList.remove('listening');

        const statusText = this.statusIndicator?.querySelector('.status-text');

        switch (state) {
            case 'listening':
                this.statusIndicator?.classList.add('listening');
                this.micBtn?.classList.add('listening');
                this.listeningOverlay?.classList.add('active');
                if (statusText) statusText.textContent = 'Dinliyor...';
                break;
            case 'speaking':
                this.robotFace?.classList.add('speaking');
                this.statusIndicator?.classList.add('speaking');
                if (statusText) statusText.textContent = 'Konuşuyor...';
                break;
            case 'thinking':
                this.robotFace?.classList.add('thinking');
                if (statusText) statusText.textContent = 'Düşünüyor...';
                break;
            default:
                if (statusText) statusText.textContent = 'Hazır';
                this.listeningOverlay?.classList.remove('active');
        }
    }

    toggleListening() {
        if (window.tombikSpeech) {
            if (window.tombikSpeech.isListening) this.stopListening();
            else window.tombikSpeech.startListening();
        } else {
            alert('Ses tanıma desteklenmiyor. Chrome veya Edge kullanın.');
        }
    }

    stopListening() {
        window.tombikSpeech?.stopListening();
        this.listeningOverlay?.classList.remove('active');
    }

    // ========== Download / PWA ==========
    openDownloadModal() {
        this.downloadModal?.classList.add('active');
    }

    closeDownloadModalFn() {
        this.downloadModal?.classList.remove('active');
    }

    async installApp() {
        if (this.deferredInstallPrompt) {
            this.deferredInstallPrompt.prompt();
            const { outcome } = await this.deferredInstallPrompt.userChoice;
            console.log('Install result:', outcome);
            this.deferredInstallPrompt = null;
            this.closeDownloadModalFn();
        } else {
            const ua = navigator.userAgent.toLowerCase();
            if (ua.includes('android')) {
                alert('Chrome menüsünden "Ana Ekrana Ekle" seçeneğini kullanarak yükleyebilirsin! 📲');
            } else if (ua.includes('iphone') || ua.includes('ipad')) {
                alert('Safari\'de paylaş butonuna (⬆️) basıp "Ana Ekrana Ekle" seçeneğini kullan! 📲');
            } else {
                alert('Tarayıcının adres çubuğundaki yükleme simgesini kullanarak yükleyebilirsin! 📲');
            }
        }
    }

    copyLink() {
        const url = window.location.href;
        if (navigator.clipboard) {
            navigator.clipboard.writeText(url).then(() => {
                this.addMessage('🔗 Link kopyalandı!', 'bot');
                if (window.tombikSpeech) window.tombikSpeech.speak('Link kopyalandı');
                this.closeDownloadModalFn();
            });
        } else {
            const ta = document.createElement('textarea');
            ta.value = url;
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            ta.remove();
            this.addMessage('🔗 Link kopyalandı!', 'bot');
            this.closeDownloadModalFn();
        }
    }

    checkInstallPrompt() {
        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            this.deferredInstallPrompt = e;
        });
    }

    registerServiceWorker() {
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('./sw.js').catch(err => {
                console.log('SW registration failed:', err);
            });
        }
    }

    // ========== Unread Messages Badge ==========
    checkUnreadMessages() {
        const badge = document.getElementById('contactBadge');
        if (!badge || !this.currentUser) return;

        try {
            const conversations = JSON.parse(localStorage.getItem('tombik_contact_conversations') || '{}');
            const msgs = conversations[this.currentUser] || [];
            const unreadCount = msgs.filter(m => m.from === 'admin' && !m.readByUser).length;

            if (unreadCount > 0) {
                badge.textContent = unreadCount;
                badge.style.display = 'flex';
            } else {
                badge.style.display = 'none';
            }
        } catch (e) {
            // silent
        }
    }

    // ========== ADMIN PANEL ==========
    bindAdminEvents() {
        const adminNavBtn = document.getElementById('adminNavBtn');
        const pwOverlay = document.getElementById('adminPasswordOverlay');
        const pwInput = document.getElementById('adminPasswordInput');
        const pwConfirm = document.getElementById('adminPwConfirm');
        const pwCancel = document.getElementById('adminPwCancel');
        const pwError = document.getElementById('adminPwError');
        const adminOverlay = document.getElementById('adminOverlay');
        const adminCloseBtn = document.getElementById('adminCloseBtn');

        // Admin button click
        adminNavBtn?.addEventListener('click', () => {
            const session = localStorage.getItem('admin_session');
            const now = Date.now();
            // If authenticated within last 5 min, open directly
            if (session && (now - parseInt(session)) < 300000) {
                this.openAdminPanel();
            } else {
                pwOverlay?.classList.add('active');
                if (pwInput) { pwInput.value = ''; pwInput.focus(); }
                if (pwError) pwError.textContent = '';
            }
        });

        // Password confirm
        pwConfirm?.addEventListener('click', () => this.checkAdminPassword());
        pwInput?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.checkAdminPassword();
        });

        // Password cancel
        pwCancel?.addEventListener('click', () => {
            pwOverlay?.classList.remove('active');
        });

        // Close admin panel
        adminCloseBtn?.addEventListener('click', () => {
            adminOverlay?.classList.remove('active');
        });

        // Tab switching
        document.getElementById('adminTabs')?.addEventListener('click', (e) => {
            const tab = e.target.closest('.admin-tab');
            if (!tab) return;
            const tabName = tab.dataset.tab;
            this.switchAdminTab(tabName);
        });

        // Vocabulary add
        document.getElementById('adminVocabAddBtn')?.addEventListener('click', () => this.adminAddVocab());
        // Photo add
        document.getElementById('adminPhotoAddBtn')?.addEventListener('click', () => this.adminAddPhoto());

        // Message reply
        document.getElementById('adminMsgReplySend')?.addEventListener('click', () => this.adminSendReply());
        document.getElementById('adminMsgReplyInput')?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.adminSendReply();
        });
        document.getElementById('adminMsgBackBtn')?.addEventListener('click', () => {
            document.getElementById('adminMsgReplySection').style.display = 'none';
            this.adminCurrentReplyUser = null;
        });
    }

    checkAdminPassword() {
        const pwInput = document.getElementById('adminPasswordInput');
        const pwError = document.getElementById('adminPwError');
        const pwOverlay = document.getElementById('adminPasswordOverlay');
        const password = pwInput?.value || '';

        if (password === 'enes1234') {
            localStorage.setItem('admin_session', Date.now().toString());
            pwOverlay?.classList.remove('active');
            this.openAdminPanel();
        } else {
            if (pwError) pwError.textContent = '❌ Hatalı şifre! Tekrar deneyin.';
            if (pwInput) { pwInput.value = ''; pwInput.focus(); }
        }
    }

    openAdminPanel() {
        const overlay = document.getElementById('adminOverlay');
        overlay?.classList.add('active');
        this.adminLoadUsers();
        this.adminLoadMessages();
        this.adminLoadVocab();
        this.adminLoadPhotos();
    }

    switchAdminTab(tabName) {
        const tabs = document.querySelectorAll('#adminTabs .admin-tab');
        tabs.forEach(t => t.classList.toggle('active', t.dataset.tab === tabName));

        const panels = {
            users: 'adminPanelUsers',
            messages: 'adminPanelMessages',
            vocabulary: 'adminPanelVocabulary',
            photos: 'adminPanelPhotos'
        };

        Object.entries(panels).forEach(([key, id]) => {
            const el = document.getElementById(id);
            if (el) el.classList.toggle('active', key === tabName);
        });

        // Hide reply section when switching tabs
        document.getElementById('adminMsgReplySection').style.display = 'none';
        this.adminCurrentReplyUser = null;
    }

    // ---------- Users ----------
    adminLoadUsers() {
        const container = document.getElementById('adminUsersList');
        if (!container) return;
        let users = [];
        try { users = JSON.parse(localStorage.getItem('tombik_users') || '[]'); } catch { }

        if (users.length === 0) {
            container.innerHTML = '<div class="admin-empty">Kayıtlı kullanıcı yok.</div>';
            return;
        }

        container.innerHTML = users.map(u => {
            const date = u.registeredAt ? new Date(u.registeredAt).toLocaleDateString('tr-TR') : 'Bilinmiyor';
            return `
                <div class="admin-list-item">
                    <div class="admin-list-avatar">${u.username[0].toUpperCase()}</div>
                    <div class="admin-list-info">
                        <div class="admin-list-name">${this.escapeHtml(u.username)}</div>
                        <div class="admin-list-sub">Kayıt: ${date}</div>
                    </div>
                </div>
            `;
        }).join('');
    }

    // ---------- Messages ----------
    adminLoadMessages() {
        const container = document.getElementById('adminMessagesList');
        if (!container) return;
        let conversations = {};
        try { conversations = JSON.parse(localStorage.getItem('tombik_contact_conversations') || '{}'); } catch { }

        const usernames = Object.keys(conversations);
        if (usernames.length === 0) {
            container.innerHTML = '<div class="admin-empty">Mesaj yok.</div>';
            return;
        }

        container.innerHTML = usernames.map(user => {
            const msgs = conversations[user];
            const last = msgs[msgs.length - 1];
            const unread = msgs.filter(m => m.from === 'user' && !m.readByAdmin).length;
            return `
                <div class="admin-list-item" style="cursor:pointer;" onclick="window.tombikApp.adminOpenReply('${user.replace(/'/g, "\\'")}')">
                    <div class="admin-list-avatar">${user[0].toUpperCase()}</div>
                    <div class="admin-list-info">
                        <div class="admin-list-name">👤 ${this.escapeHtml(user)} ${unread > 0 ? '<span class="admin-unread-badge">' + unread + '</span>' : ''}</div>
                        <div class="admin-list-sub">${last ? this.escapeHtml(last.text).substring(0, 60) : ''}</div>
                    </div>
                    <span class="admin-list-action">Yanıtla</span>
                </div>
            `;
        }).join('');
    }

    adminOpenReply(username) {
        this.adminCurrentReplyUser = username;
        document.getElementById('adminMsgReplySection').style.display = 'block';
        document.getElementById('adminMsgReplyTitle').textContent = `💬 ${username} ile Mesajlaş`;

        // Mark as read
        let conversations = {};
        try { conversations = JSON.parse(localStorage.getItem('tombik_contact_conversations') || '{}'); } catch { }
        if (conversations[username]) {
            conversations[username] = conversations[username].map(m => {
                if (m.from === 'user') m.readByAdmin = true;
                return m;
            });
            localStorage.setItem('tombik_contact_conversations', JSON.stringify(conversations));
        }
        this.adminRenderReplyChat(username);
        this.adminLoadMessages();
    }

    adminRenderReplyChat(username) {
        const container = document.getElementById('adminMsgReplyChat');
        if (!container) return;
        let conversations = {};
        try { conversations = JSON.parse(localStorage.getItem('tombik_contact_conversations') || '{}'); } catch { }
        const msgs = conversations[username] || [];

        container.innerHTML = msgs.map(m => {
            const time = m.date ? new Date(m.date).toLocaleString('tr-TR', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) : '';
            return `
                <div class="admin-chat-msg ${m.from === 'admin' ? 'admin' : 'user'}">
                    <span class="acm-sender">${m.from === 'admin' ? '🛡️ Admin' : '👤 ' + this.escapeHtml(username)}</span>
                    <span class="acm-text">${this.escapeHtml(m.text)}</span>
                    <span class="acm-time">${time}</span>
                </div>
            `;
        }).join('');
        container.scrollTop = container.scrollHeight;
    }

    adminSendReply() {
        const input = document.getElementById('adminMsgReplyInput');
        const text = input?.value.trim();
        if (!text || !this.adminCurrentReplyUser) return;

        let conversations = {};
        try { conversations = JSON.parse(localStorage.getItem('tombik_contact_conversations') || '{}'); } catch { }
        if (!conversations[this.adminCurrentReplyUser]) conversations[this.adminCurrentReplyUser] = [];
        conversations[this.adminCurrentReplyUser].push({
            from: 'admin',
            text: text,
            date: new Date().toISOString(),
            readByUser: false
        });
        localStorage.setItem('tombik_contact_conversations', JSON.stringify(conversations));
        if (input) input.value = '';
        this.adminRenderReplyChat(this.adminCurrentReplyUser);
    }

    // ---------- Vocabulary ----------
    adminLoadVocab() {
        const container = document.getElementById('adminVocabList');
        if (!container) return;
        let vocab = [];
        try { vocab = JSON.parse(localStorage.getItem('tombik_vocabulary') || '[]'); } catch { }

        if (vocab.length === 0) {
            container.innerHTML = '<div class="admin-empty">Henüz kelime eklenmemiş.</div>';
            return;
        }

        container.innerHTML = vocab.map((v, i) => `
            <div class="admin-list-item">
                <div class="admin-list-info">
                    <div class="admin-list-name">${this.escapeHtml(v.trigger)}</div>
                    <div class="admin-list-sub">${this.escapeHtml(v.response)}</div>
                </div>
                <button class="admin-list-delete" onclick="window.tombikApp.adminDeleteVocab(${i})">✕</button>
            </div>
        `).join('');
    }

    adminAddVocab() {
        const trigger = document.getElementById('adminVocabTrigger')?.value.trim();
        const response = document.getElementById('adminVocabResponse')?.value.trim();
        if (!trigger || !response) return;

        let vocab = [];
        try { vocab = JSON.parse(localStorage.getItem('tombik_vocabulary') || '[]'); } catch { }
        vocab.push({ trigger, response });
        localStorage.setItem('tombik_vocabulary', JSON.stringify(vocab));

        // Update in-memory vocabulary
        this.vocabulary = vocab;

        document.getElementById('adminVocabTrigger').value = '';
        document.getElementById('adminVocabResponse').value = '';
        this.adminLoadVocab();
    }

    adminDeleteVocab(index) {
        let vocab = [];
        try { vocab = JSON.parse(localStorage.getItem('tombik_vocabulary') || '[]'); } catch { }
        vocab.splice(index, 1);
        localStorage.setItem('tombik_vocabulary', JSON.stringify(vocab));
        this.vocabulary = vocab;
        this.adminLoadVocab();
    }

    // ---------- Photos ----------
    adminLoadPhotos() {
        const container = document.getElementById('adminPhotosList');
        if (!container) return;
        let photos = [];
        try { photos = JSON.parse(localStorage.getItem('tombik_photos') || '[]'); } catch { }

        if (photos.length === 0) {
            container.innerHTML = '<div class="admin-empty">Henüz resim eklenmemiş.</div>';
            return;
        }

        container.innerHTML = photos.map((p, i) => `
            <div class="admin-list-item">
                <img class="admin-list-preview" src="${p.data}" alt="${this.escapeHtml(p.name)}" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22/>';">
                <div class="admin-list-info">
                    <div class="admin-list-name">${this.escapeHtml(p.name)}</div>
                    <div class="admin-list-sub">${p.data.substring(0, 40)}...</div>
                </div>
                <button class="admin-list-delete" onclick="window.tombikApp.adminDeletePhoto(${i})">✕</button>
            </div>
        `).join('');
    }

    adminAddPhoto() {
        const name = document.getElementById('adminPhotoName')?.value.trim();
        const url = document.getElementById('adminPhotoUrl')?.value.trim();
        if (!name || !url) return;

        let photos = [];
        try { photos = JSON.parse(localStorage.getItem('tombik_photos') || '[]'); } catch { }
        photos.push({ name: name.toLowerCase(), data: url });
        localStorage.setItem('tombik_photos', JSON.stringify(photos));

        // Update in-memory photos
        this.photos = photos;

        document.getElementById('adminPhotoName').value = '';
        document.getElementById('adminPhotoUrl').value = '';
        this.adminLoadPhotos();
    }

    adminDeletePhoto(index) {
        let photos = [];
        try { photos = JSON.parse(localStorage.getItem('tombik_photos') || '[]'); } catch { }
        photos.splice(index, 1);
        localStorage.setItem('tombik_photos', JSON.stringify(photos));
        this.photos = photos;
        this.adminLoadPhotos();
    }
}

// Initialize
window.addEventListener('DOMContentLoaded', () => {
    window.tombikApp = new TombikApp();
});
