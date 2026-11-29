(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var dialog = $('characters'), canvas = $('characters-canvas'), opener = $('character-button');
  var closeButton = $('characters-close'), message = $('characters-status'), action = $('character-action');
  var cards = Array.prototype.slice.call(dialog.querySelectorAll('[data-character]'));
  var wallet = window.RunnerCoinWallet, key = 'milkfrog-character-v1';
  var itemButton=$('character-items'),shop=$('item-shop'),shopBack=$('item-shop-back'),shopBuy=$('item-shop-buy'),shopBusy=false;
  shop.hidden=true;
  var selected = 'milkfrog', viewed = 'milkfrog', adapter = null, busy = false, operation = 0;
  try { var saved=RunnerStorage.getItem(key);if ((saved==='ice'||saved==='whale'||saved==='birthday'||saved==='niulai'||saved==='teio'||saved==='zhao'||saved==='suit'||saved==='jk'||saved==='sedan')&&wallet.ownsCharacter(saved))selected=saved; } catch (ignored) {}
  viewed = selected;

  function name(id) { return id === 'ice' ? '冰冰冰' : id === 'sedan' ? '公路之王' : id === 'zhao' ? '赵蛙' : id === 'suit' ? '西装奶蛙' : id === 'jk' ? 'JK奶蛙' : id === 'teio' ? '邦友的酒' : id === 'niulai' ? '牛来' : id === 'ice' || id === 'whale' ? '鲸鱼娘' : id === 'birthday' ? '生日奶蛙' : '奶蛙'; }
  function preview() {
    var img = $('character-portrait-' + viewed), large = $('character-preview');
    $('character-preview-name').textContent = name(viewed);
    large.alt = name(viewed) + '角色预览'; large.hidden = img.hidden;
    if (!img.hidden) large.src = img.src;
  }
  function render() {
    preview();
    $('item-shop-name').textContent='坐骑券';
    itemButton.disabled=busy;shopBuy.disabled=shopBusy||wallet.balance()<100;
    $('item-shop-coins').textContent=wallet.balance();$('item-shop-stock').textContent=wallet.hasMountInventory()?wallet.mountCount():window.MountInventory?window.MountInventory.remaining():10;
    shopBuy.setAttribute('aria-label','100金币购买1张坐骑券');
    $('sausage-shop-stock').textContent=wallet.sausageCount();$('sausage-shop-buy').disabled=shopBusy||wallet.balance()<1000;
    cards.forEach(function (card) {
      var id = card.dataset.character;
      card.setAttribute('aria-pressed', String(id === viewed)); card.disabled = busy;
      card.setAttribute('aria-label', '预览' + name(id) + (id === selected ? '，使用中' : wallet.ownsCharacter(id) ? '，已拥有' : '，未拥有'));
      card.querySelector('.character-choice').textContent = id === selected ? '使用中' : wallet.ownsCharacter(id) ? '已拥有' : '未拥有';
    });
    var owned = wallet.ownsCharacter(viewed), active = owned && viewed === selected;
    var price = wallet.characterPrice(viewed), enough = wallet.balance() >= price;
    $('character-action-coin').hidden = owned;
    $('character-action-text').textContent = owned ? (active ? '使用中' : '使用') : price + ' 购买';
    action.dataset.mode = owned ? 'use' : 'buy';
    action.disabled = busy || active || (!owned && !enough);
    action.setAttribute('aria-label', owned ? (active ? '正在使用' : '使用') + name(viewed) : price + '金币购买' + name(viewed) + (enough ? '' : '，金币不足'));
    action.title = !owned && !enough ? '金币不足' : '';
  }
  function resize() {
    var scale = Math.min(innerWidth / 720, innerHeight / 1280);
    canvas.style.transform = 'translate(-50%,-50%) scale(' + scale + ')';
    canvas.style.setProperty('--character-extra-bottom', Math.max(0, (innerHeight / scale - 1280) / 2) + 'px');
  }
  function focusControl(control) {
    // Some WebViews scroll overflow-hidden ancestors when focusing a scaled control.
    try { control.focus({ preventScroll: true }); } catch (ignored) { control.focus(); }
    [dialog, canvas, $('game')].forEach(function (node) { node.scrollTop = 0; node.scrollLeft = 0; });
  }
  function close(focus) {
    if (dialog.hidden) return;
    var wasShop=!shop.hidden;operation++; busy = false; dialog.hidden = true;shop.hidden=true;dialog.removeAttribute('data-item-shop');
    $('game').removeAttribute('data-character-page');
    $('panel').inert = false; $('leaderboard-button').inert = false; opener.inert = false;itemButton.inert=false;
    dialog.setAttribute('aria-labelledby','characters-title');if (focus !== false && !opener.hidden) focusControl(wasShop?itemButton:opener);
  }
  opener.addEventListener('click', function () {
    if (!adapter || !adapter.canOpen() || opener.hidden) return;
    if (window.RunnerLeaderboards) window.RunnerLeaderboards.close(false);
    viewed = selected; busy = false; dialog.hidden = false;
    $('game').setAttribute('data-character-page', 'true');
    $('panel').inert = true; $('leaderboard-button').inert = true; opener.inert = true;itemButton.inert=true;
    message.textContent = ''; resize(); render(); focusControl(closeButton); adapter.preload();
  });
  closeButton.addEventListener('click', function () { close(); });
  dialog.addEventListener('keydown', function (e) {
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault();if(!shop.hidden)closeShop();else close(); }
    if (e.key === 'Tab') {
      var focusable = shop.hidden?[closeButton].concat(action.disabled ? [] : [action], cards.filter(function (c) { return !c.disabled; })):[shopBack].concat(shopBuy.disabled?[]:[shopBuy],$('sausage-shop-buy').disabled?[]:[$('sausage-shop-buy')]);
      var i = focusable.indexOf(document.activeElement); e.preventDefault();
      focusControl(focusable[(i + (e.shiftKey ? -1 : 1) + focusable.length) % focusable.length]);
    }
  });
  cards.forEach(function (card) {
    card.addEventListener('click', function () {
      if (busy || !adapter || dialog.hidden) return;
      var id = card.dataset.character;
      if (id === viewed) return;
      var token = ++operation; busy = true; render(); message.textContent = '正在加载…';
      adapter.preview(id).then(function () {
        if (token !== operation) return;
        viewed = id; busy = false; message.textContent = ''; render(); focusControl(card);
      }, function () {
        if (token !== operation) return;
        busy = false; render(); message.textContent = '角色加载失败，请重试';
      });
    });
  });
  action.addEventListener('click', function () {
    if (busy || !adapter || dialog.hidden || action.disabled) return;
    message.textContent = '';
    if (!wallet.ownsCharacter(viewed)) {
      var result = wallet.buyCharacter(viewed);if(result.ok)RunnerStorage.flush().catch(function(){}); render();
      if (!result.ok && result.reason === 'storage') message.textContent = '购买未保存，请重试';
      return;
    }
    var token = ++operation; busy = true; render();
    adapter.select(viewed).then(function () {
      if (token !== operation) return;
      busy = false; render();
    }, function () {
      if (token !== operation) return;
      busy = false; render(); message.textContent = '切换失败，请重试';
    });
  });
  function closeShop(){close();}
  itemButton.addEventListener('click',function(){
    if(!adapter||!adapter.canOpen()||itemButton.hidden)return;
    if(window.RunnerLeaderboards)window.RunnerLeaderboards.close(false);
    viewed=selected;busy=false;dialog.hidden=false;shop.hidden=false;dialog.setAttribute('data-item-shop','true');dialog.setAttribute('aria-labelledby','item-shop-title');$('game').setAttribute('data-character-page','true');
    $('panel').inert=true;$('leaderboard-button').inert=true;opener.inert=true;itemButton.inert=true;
    $('item-shop-status').textContent='';$('sausage-shop-status').textContent='';resize();render();focusControl(shopBack);
  });
  shopBack.addEventListener('click',closeShop);
  shopBuy.addEventListener('click',function(){
    if(shopBusy||shop.hidden||dialog.hidden||shopBuy.disabled)return;
    shopBusy=true;$('item-shop-status').textContent='';render();
    wallet.buyMount().then(function(result){shopBusy=false;render();if(!result.ok&&result.reason==='storage')$('item-shop-status').textContent='购买未保存，请重试';});
  });
  $('sausage-shop-buy').addEventListener('click',function(){if(shopBusy||shop.hidden||dialog.hidden||this.disabled)return;shopBusy=true;$('sausage-shop-status').textContent='';render();wallet.buySausage().then(function(result){shopBusy=false;render();if(!result.ok)$('sausage-shop-status').textContent=result.reason==='funds'?'金币不足':'购买未保存，请重试';});});
  window.addEventListener('resize', resize);
  window.RunnerCharacters = {
    connect: function (a) { adapter = a; }, current: function () { return selected; },
    previewed: function () { return viewed; }, owns: wallet.ownsCharacter,
    setCurrent: function (id) {
      selected = (id === 'ice' || id === 'whale' || id === 'birthday' || id === 'niulai' || id === 'teio' || id === 'zhao' || id === 'suit' || id === 'jk' || id === 'sedan') && wallet.ownsCharacter(id) ? id : 'milkfrog';
      if (dialog.hidden) viewed = selected;
      try { RunnerStorage.setItem(key, selected); } catch (ignored) {}
      render();
    },
    setPortrait: function (id, url) { var img = $('character-portrait-' + id); img.src = url; img.hidden = false; preview(); },
    close: close, isOpen: function () { return !dialog.hidden; }, isItemShopOpen: function(){return !dialog.hidden&&!shop.hidden;}
  };
  wallet.subscribe(render); resize();
}());
