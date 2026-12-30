self.addEventListener('install',function(e){e.waitUntil(self.skipWaiting());});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(keys){return Promise.all(keys.filter(function(k){return k.indexOf('family-card-')===0;}).map(function(k){return caches.delete(k);}));}).then(function(){return self.clients.claim();}));});
