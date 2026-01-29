const CACHE_NAME = 'scanflow-v2';
const urlsToCache = [
    '/',
    '/index.html',
    '/styles.css',
    '/app.js',
    '/manifest.json',
    'https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap',
    'https://unpkg.com/@zxing/library@latest'
];

// Fichiers de l'application à toujours récupérer du réseau en priorité
const networkFirstFiles = ['/index.html', '/styles.css', '/app.js', '/'];

// Installation du Service Worker
self.addEventListener('install', (event) => {
    console.log('Service Worker: Installation');
    
    // Force le nouveau Service Worker à devenir actif immédiatement
    self.skipWaiting();
    
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => {
                console.log('Service Worker: Mise en cache des fichiers');
                return cache.addAll(urlsToCache);
            })
            .catch((error) => {
                console.error('Erreur lors de la mise en cache:', error);
            })
    );
});

// Activation du Service Worker
self.addEventListener('activate', (event) => {
    console.log('Service Worker: Activation');
    
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    // Supprimer TOUS les anciens caches
                    if (cacheName !== CACHE_NAME) {
                        console.log('Service Worker: Suppression ancien cache', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
    
    // Prendre le contrôle de toutes les pages immédiatement
    return self.clients.claim();
});

// Interception des requêtes réseau - Network First pour les fichiers app
self.addEventListener('fetch', (event) => {
    const url = new URL(event.request.url);
    const isAppFile = networkFirstFiles.some(file => url.pathname === file || url.pathname.endsWith(file));
    
    if (isAppFile) {
        // Stratégie Network First pour les fichiers de l'app
        event.respondWith(
            fetch(event.request)
                .then((response) => {
                    // Mettre à jour le cache avec la nouvelle version
                    const responseToCache = response.clone();
                    caches.open(CACHE_NAME).then((cache) => {
                        cache.put(event.request, responseToCache);
                    });
                    return response;
                })
                .catch(() => {
                    // Si hors ligne, utiliser le cache
                    return caches.match(event.request);
                })
        );
    } else {
        // Cache First pour les autres ressources (fonts, librairies, etc.)
        event.respondWith(
            caches.match(event.request)
                .then((response) => {
                    if (response) {
                        return response;
                    }

                    return fetch(event.request)
                        .then((response) => {
                            if (!response || response.status !== 200 || response.type !== 'basic') {
                                return response;
                            }

                            const responseToCache = response.clone();
                            caches.open(CACHE_NAME).then((cache) => {
                                cache.put(event.request, responseToCache);
                            });

                            return response;
                        })
                        .catch((error) => {
                            console.error('Erreur fetch:', error);
                            
                            // Retourner une page hors ligne personnalisée si nécessaire
                            if (event.request.destination === 'document') {
                                return caches.match('/index.html');
                            }
                        });
                })
        );
    }
});

// Gestion des messages du client
self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
    
    // Forcer la mise à jour du cache
    if (event.data && event.data.type === 'CLEAR_CACHE') {
        caches.keys().then((cacheNames) => {
            cacheNames.forEach((cacheName) => {
                caches.delete(cacheName);
            });
        });
    }
});

// Synchronisation en arrière-plan (pour les scans hors ligne)
self.addEventListener('sync', (event) => {
    if (event.tag === 'sync-scans') {
        event.waitUntil(syncScans());
    }
});

async function syncScans() {
    console.log('Service Worker: Synchronisation des scans');
    // Logique de synchronisation des données quand la connexion est rétablie
    // Cette fonction serait appelée automatiquement quand l'appareil retrouve la connexion
}

// Notification push (optionnel)
self.addEventListener('push', (event) => {
    const options = {
        body: event.data ? event.data.text() : 'Nouvelle notification',
        icon: '/icon-192.png',
        badge: '/badge-72.png',
        vibrate: [200, 100, 200],
        data: {
            dateOfArrival: Date.now(),
            primaryKey: 1
        }
    };

    event.waitUntil(
        self.registration.showNotification('ScanFlow', options)
    );
});

// Gestion des clics sur les notifications
self.addEventListener('notificationclick', (event) => {
    console.log('Notification cliquée:', event.notification.tag);
    event.notification.close();

    event.waitUntil(
        clients.openWindow('/')
    );
});
