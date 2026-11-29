(function(){
  var paths=["vendor/three.min.js?v=ice-price-209", "vendor/GLTFLoader.js?v=ice-price-209", "motion-lab/motions.js?v=ice-price-209", "assets/wall-calligraphy.js?v=ice-price-209", "map-scenery.js?v=ice-price-209", "maps.js?v=ice-price-209", "settings.js?v=ice-price-209", "sound.js?v=ice-price-209", "coin-wallet.js?v=ice-price-209", "revive.js?v=ice-price-209", "mount-inventory.js?v=ice-price-209", "mount.js?v=ice-price-209", "assets/whale-wall-calligraphy.js?v=ice-price-209", "birthday.js?v=ice-price-209", "assets/birthday-wall-calligraphy.js?v=ice-price-209", "assets/niulai-wall-calligraphy.js?v=ice-price-209", "assets/bangdream-wall-calligraphy.js?v=ice-price-209", "vehicle-character.js?v=ice-price-209", "ice-character.js?v=ice-price-209", "home.js?v=ice-price-209", "toy-rankings.js?v=ice-price-209", "leaderboards.js?v=ice-price-209", "pursuers.js?v=ice-price-209", "mounts.js?v=ice-price-209", "characters.js?v=ice-price-209", "character-preview.js?v=ice-price-209", "fan-benefits.js?v=ice-price-209", "game.js?v=ice-price-209"];document.getElementById('message').textContent='正在读取存档…';
  window.RunnerStorageReady.then(function(){
    var next=Promise.resolve();paths.forEach(function(path){next=next.then(function(){return new Promise(function(resolve,reject){var s=document.createElement('script');s.src=path;s.onload=resolve;s.onerror=function(){reject(Error('资源加载失败，请重新打开'));};document.head.appendChild(s);});});});return next;
  }).catch(function(e){
    var p=document.getElementById('panel');p.hidden=false;
    document.getElementById('message').textContent=e&&e.message||'云存档读取失败，请确认登录后重试';
    var b=document.getElementById('start');b.disabled=false;b.textContent='重新读取存档';b.onclick=function(){location.reload();};
  });
}());
