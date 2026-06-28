/**
 * @file sw.js
 * @description Service Worker de la PWA para soporte offline y cacheo de recursos estáticos.
 */
const CACHE_NAME = 'templo-hierro-v6-cache';
const ASSETS = [
    './',
    './index.html',
    './manifest.json',
    './css/base.css',
    './css/layout.css',
    './css/components.css',
    './css/modules.css',
    './css/animations.css',
    './js/db.js',
    './js/xp.js',
    './js/audio.js',
    './js/daily-reset.js',
    './js/stats.js',
    './js/dashboard.js',
    './js/tareas.js',
    './js/callo.js',
    './js/rebanio.js',
    './js/rutinas.js',
    './js/forja.js',
    './js/crisis.js',
    './js/ui.js',
    './js/notificaciones.js',
    './js/init.js',
    './assets/icons/icon-192.png',
    './assets/icons/icon-512.png',
    'https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Space+Mono:wght@400;700&family=DM+Sans:wght@400;500;600;700&display=swap',
    'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css'
];

// Instalación del Service Worker y almacenamiento de los recursos en la caché
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                return cache.addAll(ASSETS);
            })
            .then(() => {
                return self.skipWaiting();
            })
            .catch(err => {
                console.error('Error al precachear recursos en el Service Worker:', err);
            })
    );
});

// Activación y limpieza de cachés antiguas obsoletas
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(keys => {
            return Promise.all(
                keys.map(key => {
                    if (key !== CACHE_NAME) {
                        return caches.delete(key);
                    }
                })
            );
        }).then(() => {
            return self.clients.claim();
        })
    );
});

// Intercepción de peticiones HTTP para servir desde caché primero (Offline First)
self.addEventListener('fetch', event => {
    // Solo cachear peticiones de tipo GET
    if (event.request.method !== 'GET') return;

    event.respondWith(
        caches.match(event.request)
            .then(cachedResponse => {
                if (cachedResponse) {
                    return cachedResponse;
                }
                
                // Fallback a red y cacheo de nuevos recursos si es posible
                return fetch(event.request)
                    .then(networkResponse => {
                        // Evitar cachear respuestas erróneas o de extensiones externas
                        if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
                            return networkResponse;
                        }
                        
                        const responseToCache = networkResponse.clone();
                        caches.open(CACHE_NAME).then(cache => {
                            cache.put(event.request, responseToCache);
                        });
                        
                        return networkResponse;
                    })
                    .catch(() => {
                        // En caso de fallo absoluto y offline, reaccionar
                        return Response.error();
                    });
            })
    );
});
