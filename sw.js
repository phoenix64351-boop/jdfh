'use strict';

var CACHE_NAME = 'national-address-jdsa4249-v1';

var CORE_ASSETS = [
    './',
    './index.html',
    './hom.jpg',
    './hom.webp',
    './hom-thumb.webp',
    './qr.png',
    './favicon.png',
    './icon-192.png',
    './icon-512.png',
    './manifest.webmanifest'
];

self.addEventListener('install', function (event) {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(function (cache) { return cache.addAll(CORE_ASSETS); })
            .then(function () { return self.skipWaiting(); })
    );
});

self.addEventListener('activate', function (event) {
    event.waitUntil(
        caches.keys()
            .then(function (keys) {
                return Promise.all(keys.map(function (key) {
                    if (key !== CACHE_NAME) return caches.delete(key);
                }));
            })
            .then(function () { return self.clients.claim(); })
    );
});

self.addEventListener('fetch', function (event) {
    var request = event.request;
    if (request.method !== 'GET') return;

    var url = new URL(request.url);
    if (url.origin !== self.location.origin) return;

    // الصفحة نفسها: نجيب النسخة الجديدة أولًا، ونرجع للنسخة المحفوظة عند انقطاع الإنترنت.
    if (request.mode === 'navigate') {
        event.respondWith(
            fetch(request).then(function (response) {
                if (response && response.ok) {
                    var copy = response.clone();
                    caches.open(CACHE_NAME).then(function (cache) {
                        cache.put('./index.html', copy);
                    });
                }
                return response;
            }).catch(function () {
                return caches.match('./index.html');
            })
        );
        return;
    }

    // بقية الملفات: من الكاش أولًا لسرعة الفتح.
    event.respondWith(
        caches.match(request, { ignoreSearch: true }).then(function (cached) {
            if (cached) return cached;
            return fetch(request).then(function (response) {
                if (response && response.ok && response.type === 'basic') {
                    var copy = response.clone();
                    caches.open(CACHE_NAME).then(function (cache) {
                        cache.put(request, copy);
                    });
                }
                return response;
            });
        })
    );
});
