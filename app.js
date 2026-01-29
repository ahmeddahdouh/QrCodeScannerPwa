// ============================================
// CONFIGURATION & INITIALISATION
// ============================================

const DB_NAME = 'ScanFlowDB';
const DB_VERSION = 1;
const STORE_USERS = 'users';
const STORE_SCANS = 'scans';
const CACHE_NAME = 'scanflow-v1';

let db = null;
let currentUser = null;
let codeReader = null;
let scanStream = null;

// ============================================
// INDEXEDDB
// ============================================

function initDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
            db = request.result;
            resolve(db);
        };

        request.onupgradeneeded = (event) => {
            const db = event.target.result;

            // Store pour les utilisateurs
            if (!db.objectStoreNames.contains(STORE_USERS)) {
                const userStore = db.createObjectStore(STORE_USERS, { keyPath: 'email' });
                userStore.createIndex('email', 'email', { unique: true });
            }

            // Store pour les scans
            if (!db.objectStoreNames.contains(STORE_SCANS)) {
                const scanStore = db.createObjectStore(STORE_SCANS, { keyPath: 'id', autoIncrement: true });
                scanStore.createIndex('userEmail', 'userEmail', { unique: false });
                scanStore.createIndex('code', 'code', { unique: false });
                scanStore.createIndex('timestamp', 'timestamp', { unique: false });
            }
        };
    });
}

// Opérations DB
async function addUser(user) {
    const transaction = db.transaction([STORE_USERS], 'readwrite');
    const store = transaction.objectStore(STORE_USERS);
    return store.add(user);
}

async function getUser(email) {
    const transaction = db.transaction([STORE_USERS], 'readonly');
    const store = transaction.objectStore(STORE_USERS);
    return new Promise((resolve, reject) => {
        const request = store.get(email);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

async function addScan(scan) {
    const transaction = db.transaction([STORE_SCANS], 'readwrite');
    const store = transaction.objectStore(STORE_SCANS);
    return new Promise((resolve, reject) => {
        const request = store.add(scan);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

async function getUserScans(userEmail) {
    const transaction = db.transaction([STORE_SCANS], 'readonly');
    const store = transaction.objectStore(STORE_SCANS);
    const index = store.index('userEmail');
    
    return new Promise((resolve, reject) => {
        const request = index.getAll(userEmail);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

async function clearUserScans(userEmail) {
    const transaction = db.transaction([STORE_SCANS], 'readwrite');
    const store = transaction.objectStore(STORE_SCANS);
    const index = store.index('userEmail');
    
    return new Promise((resolve, reject) => {
        const request = index.openCursor(IDBKeyRange.only(userEmail));
        request.onsuccess = (event) => {
            const cursor = event.target.result;
            if (cursor) {
                cursor.delete();
                cursor.continue();
            } else {
                resolve();
            }
        };
        request.onerror = () => reject(request.error);
    });
}

// ============================================
// SERVICE WORKER & CACHE
// ============================================

if ('serviceWorker' in navigator) {
    window.addEventListener('load', async () => {
        try {
            const registration = await navigator.serviceWorker.register('sw.js');
            console.log('Service Worker enregistré:', registration);
            
            // Vérifier les mises à jour immédiatement
            registration.update();
            
            // Écouter les mises à jour du Service Worker
            registration.addEventListener('updatefound', () => {
                const newWorker = registration.installing;
                console.log('Nouveau Service Worker trouvé');
                
                newWorker.addEventListener('statechange', () => {
                    if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                        // Nouveau SW prêt, forcer l'activation
                        newWorker.postMessage({ type: 'SKIP_WAITING' });
                        console.log('Mise à jour du Service Worker appliquée');
                        // Recharger la page pour utiliser le nouveau SW
                        window.location.reload();
                    }
                });
            });
            
            // Recharger quand le nouveau SW prend le contrôle
            let refreshing = false;
            navigator.serviceWorker.addEventListener('controllerchange', () => {
                if (!refreshing) {
                    refreshing = true;
                    window.location.reload();
                }
            });
            
        } catch (error) {
            console.log('Erreur Service Worker:', error);
        }
    });
}

// ============================================
// AUTHENTIFICATION
// ============================================

function hashPassword(password) {
    // Simple hash pour la démo (utiliser bcrypt en production)
    let hash = 0;
    for (let i = 0; i < password.length; i++) {
        const char = password.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
    }
    return hash.toString(36);
}

async function register(name, email, password) {
    try {
        const existingUser = await getUser(email);
        if (existingUser) {
            throw new Error('Un compte existe déjà avec cet email');
        }

        const user = {
            name,
            email,
            password: hashPassword(password),
            createdAt: new Date().toISOString()
        };

        await addUser(user);
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

async function login(email, password) {
    try {
        const user = await getUser(email);
        if (!user) {
            throw new Error('Email ou mot de passe incorrect');
        }

        if (user.password !== hashPassword(password)) {
            throw new Error('Email ou mot de passe incorrect');
        }

        currentUser = user;
        localStorage.setItem('currentUser', JSON.stringify(user));
        return { success: true, user };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

function logout() {
    currentUser = null;
    localStorage.removeItem('currentUser');
    stopScanner();
    document.getElementById('auth-screen').style.display = 'block';
    showScreen('auth-screen');
}

function checkAuth() {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        document.getElementById('auth-screen').style.display = 'none';
        showScreen('scanner-screen');
        updateUserInfo();
        loadHistory();
    }
}

function updateUserInfo() {
    if (currentUser) {
        document.getElementById('user-name').textContent = currentUser.name;
    }
}

// ============================================
// INTERFACE
// ============================================

function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
        screen.style.display = 'none';
    });
    const targetScreen = document.getElementById(screenId);
    targetScreen.classList.add('active');
    targetScreen.style.display = 'block';
}

function showView(viewId) {
    document.querySelectorAll('.view').forEach(view => {
        view.classList.remove('active');
    });
    document.getElementById(viewId).classList.add('active');

    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`[data-view="${viewId.replace('-view', '')}"]`)?.classList.add('active');
}

function showToast(message, duration = 3000) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, duration);
}

// ============================================
// SCANNER QR/BARCODE
// ============================================

async function initScanner() {
    try {
        codeReader = new ZXing.BrowserMultiFormatReader();
        console.log('Scanner initialisé');
    } catch (error) {
        console.error('Erreur initialisation scanner:', error);
        showToast('Erreur d\'initialisation du scanner');
    }
}

async function startScanner() {
    try {
        const videoElement = document.getElementById('video');
        
        document.getElementById('start-scan-btn').style.display = 'none';
        document.getElementById('stop-scan-btn').style.display = 'flex';
        document.getElementById('scan-result').style.display = 'none';

        // Utiliser decodeFromVideoDevice pour scanner en continu
        codeReader.decodeFromVideoDevice(null, videoElement, (result, error) => {
            if (result) {
                handleScanResult(result.text);
            }
            // Ignorer les erreurs de non-détection
        });
        
        scanStream = true; // Marquer comme actif
    } catch (error) {
        console.error('Erreur démarrage scanner:', error);
        showToast('Impossible d\'accéder à la caméra');
    }
}

function stopScanner() {
    if (codeReader) {
        codeReader.reset();
    }
    scanStream = null;

    const videoElement = document.getElementById('video');
    videoElement.srcObject = null;

    document.getElementById('start-scan-btn').style.display = 'flex';
    document.getElementById('stop-scan-btn').style.display = 'none';
}

async function handleScanResult(code) {
    stopScanner();

    // Afficher le résultat
    document.getElementById('scan-result-text').textContent = code;
    document.getElementById('scan-result').style.display = 'block';

    // Vérifier si c'est un duplicata
    const existingScans = await getUserScans(currentUser.email);
    const isDuplicate = existingScans.some(scan => scan.code === code);

    // Enregistrer le scan
    const scan = {
        code,
        userEmail: currentUser.email,
        timestamp: new Date().toISOString(),
        isDuplicate
    };

    await addScan(scan);

    if (isDuplicate) {
        showToast('⚠️ Code déjà scanné (duplicata)');
    } else {
        showToast('✓ Code enregistré avec succès');
    }

    // Vibration si disponible
    if ('vibrate' in navigator) {
        navigator.vibrate(200);
    }

    loadHistory();
}

// ============================================
// HISTORIQUE
// ============================================

async function loadHistory() {
    const scans = await getUserScans(currentUser.email);
    scans.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    const historyList = document.getElementById('history-list');
    
    if (scans.length === 0) {
        historyList.innerHTML = `
            <div class="empty-state">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                    <polyline points="7 10 12 15 17 10"/>
                    <line x1="12" y1="15" x2="12" y2="3"/>
                </svg>
                <h3>Aucun scan enregistré</h3>
                <p>Commencez à scanner des codes pour voir l'historique</p>
            </div>
        `;
        updateStats(scans);
        return;
    }

    historyList.innerHTML = scans.map(scan => {
        const date = new Date(scan.timestamp);
        const formattedDate = date.toLocaleDateString('fr-FR', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
        const formattedTime = date.toLocaleTimeString('fr-FR', {
            hour: '2-digit',
            minute: '2-digit'
        });

        return `
            <div class="history-item">
                <div class="history-item-content">
                    <div class="history-item-code">${scan.code}</div>
                    <div class="history-item-meta">
                        <span>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 14px; height: 14px;">
                                <rect x="3" y="4" width="18" height="18" rx="2"/>
                                <line x1="16" y1="2" x2="16" y2="6"/>
                                <line x1="8" y1="2" x2="8" y2="6"/>
                                <line x1="3" y1="10" x2="21" y2="10"/>
                            </svg>
                            ${formattedDate}
                        </span>
                        <span>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 14px; height: 14px;">
                                <circle cx="12" cy="12" r="10"/>
                                <polyline points="12 6 12 12 16 14"/>
                            </svg>
                            ${formattedTime}
                        </span>
                    </div>
                </div>
                <div class="history-item-actions">
                    ${scan.isDuplicate ? '<span class="badge badge-duplicate">Duplicata</span>' : ''}
                    <button class="btn btn-icon" onclick="copyToClipboard('${scan.code}')" title="Copier">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <rect x="9" y="9" width="13" height="13" rx="2"/>
                            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                        </svg>
                    </button>
                </div>
            </div>
        `;
    }).join('');

    updateStats(scans);
}

function updateStats(scans) {
    const uniqueCodes = new Set(scans.map(s => s.code));
    const duplicates = scans.filter(s => s.isDuplicate);

    document.getElementById('total-scans').textContent = scans.length;
    document.getElementById('unique-scans').textContent = uniqueCodes.size;
    document.getElementById('duplicates').textContent = duplicates.length;
}

function filterHistory(searchTerm) {
    const items = document.querySelectorAll('.history-item');
    const term = searchTerm.toLowerCase();

    items.forEach(item => {
        const code = item.querySelector('.history-item-code').textContent.toLowerCase();
        if (code.includes(term)) {
            item.style.display = 'flex';
        } else {
            item.style.display = 'none';
        }
    });
}

async function clearHistory() {
    if (!confirm('Êtes-vous sûr de vouloir effacer tout l\'historique ?')) {
        return;
    }

    await clearUserScans(currentUser.email);
    loadHistory();
    showToast('Historique effacé');
}

// ============================================
// UTILITAIRES
// ============================================

function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
        showToast('Code copié dans le presse-papiers');
    }).catch(() => {
        showToast('Erreur lors de la copie');
    });
}

// ============================================
// EVENT LISTENERS
// ============================================

document.addEventListener('DOMContentLoaded', async () => {
    // Initialiser la DB
    await initDB();
    await initScanner();

    // Vérifier l'authentification
    checkAuth();

    // Onglets authentification
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const tab = btn.dataset.tab;
            
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            document.querySelectorAll('.auth-form').forEach(form => {
                form.classList.remove('active');
            });
            document.getElementById(`${tab}-form`).classList.add('active');
        });
    });

    // Formulaire d'inscription
    document.getElementById('register-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const name = document.getElementById('register-name').value;
        const email = document.getElementById('register-email').value;
        const password = document.getElementById('register-password').value;
        const confirm = document.getElementById('register-confirm').value;
        const errorEl = document.getElementById('register-error');

        if (password !== confirm) {
            errorEl.textContent = 'Les mots de passe ne correspondent pas';
            return;
        }

        if (password.length < 6) {
            errorEl.textContent = 'Le mot de passe doit contenir au moins 6 caractères';
            return;
        }

        const result = await register(name, email, password);
        
        if (result.success) {
            showToast('Compte créé avec succès !');
            // Passer à la connexion
            document.querySelector('[data-tab="login"]').click();
            document.getElementById('login-email').value = email;
            document.getElementById('register-form').reset();
            errorEl.textContent = '';
        } else {
            errorEl.textContent = result.error;
        }
    });

    // Formulaire de connexion
    document.getElementById('login-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;
        const errorEl = document.getElementById('login-error');

        const result = await login(email, password);
        
        if (result.success) {
            showToast('Connexion réussie !');
            showScreen('scanner-screen');
            updateUserInfo();
            loadHistory();
            document.getElementById('login-form').reset();
            errorEl.textContent = '';
        } else {
            errorEl.textContent = result.error;
        }
    });

    // Déconnexion
    document.getElementById('logout-btn').addEventListener('click', logout);

    // Navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const view = btn.dataset.view;
            showView(`${view}-view`);
            
            if (view === 'history') {
                loadHistory();
            }
        });
    });

    // Scanner
    document.getElementById('start-scan-btn').addEventListener('click', startScanner);
    document.getElementById('stop-scan-btn').addEventListener('click', stopScanner);
    
    document.getElementById('new-scan-btn').addEventListener('click', () => {
        document.getElementById('scan-result').style.display = 'none';
        document.getElementById('start-scan-btn').style.display = 'flex';
    });

    document.getElementById('copy-result-btn').addEventListener('click', () => {
        const code = document.getElementById('scan-result-text').textContent;
        copyToClipboard(code);
    });

    // Historique
    document.getElementById('search-history').addEventListener('input', (e) => {
        filterHistory(e.target.value);
    });

    document.getElementById('clear-history-btn').addEventListener('click', clearHistory);
});
