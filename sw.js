const CACHE_NAME = 'pokerogue-mini-v28';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './game.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable.png',
  './screenshots/gameplay-wide.png',
  './assets/background/title.png',
  './assets/background/starter.png',
  './assets/background/battle.png',
  './assets/background/battle_volcano.png',
  './assets/background/battle_space.png',
  './assets/ui/pokeball.png',
  './assets/ui/trainer_back.png',
  './assets/ui/candy.png',
  './assets/pikachu/00.png',
  './assets/charmander/00.png',
  './assets/squirtle/00.png',
  './assets/bulbasaur/00.png',
  './assets/chimchar/00.png',
  './assets/enemy/00.png',
  './assets/skills/thunder/00.png',
  './assets/skills/fire/00.png',
  './assets/skills/water/00.png',
  './assets/skills/leaf/00.png',
  './assets/skills/slash/00.png',
  './assets/skills/debuff/00.png',
  './assets/skills/flamewheel/00.png'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((cached) => {
      return cached || fetch(event.request).catch(() => caches.match('./index.html'));
    })
  );
});
