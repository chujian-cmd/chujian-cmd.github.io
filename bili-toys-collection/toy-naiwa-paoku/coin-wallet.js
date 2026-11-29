(function () {
  'use strict';
  var KEY = 'milkfrog-wallet-v2', LEGACY_KEY = 'milkfrog-coins-v1';
  var saved = 0, whaleOwned = false, pending = 0, timer = null, listeners = [];
  var paidCharacters=['ice','teio','sedan','zhao','suit','jk'],paidPursuers=['doubao','bigdog'],ownedCharacters=[],ownedPursuers=[];
  function ownership(list,catalog){return Array.isArray(list)?catalog.filter(function(id){return list.indexOf(id)!==-1;}):[];}
  var fanRewardClaimed=false;
  var niulaiOwned=false,bearOwned=false,sausageCount=0,reviveInventoryTask=null;
  var mountCount = 10, mountManaged = false, mountPurchaseTask = null;
  function parse(value) {
    if (typeof value !== 'string' || !/^\d+$/.test(value)) return null;
    var n = Number(value);
    return Number.isSafeInteger(n) && n >= 0 ? n : null;
  }
  function read() {
    try {
      var value = RunnerStorage.getItem(KEY);
      if (value == null) { var oldMounts=parse(RunnerStorage.getItem('milkfrog-kangaroo-count-v1')); return { coins: parse(RunnerStorage.getItem(LEGACY_KEY)) || 0, whale: false, mounts:oldMounts===null?10:oldMounts, managed:false,sausages:0 }; }
      var record = JSON.parse(value);
      if (!record || !Number.isSafeInteger(record.coins) || record.coins < 0) return null;
      var managed=Number.isSafeInteger(record.mounts)&&record.mounts>=0,oldMounts=parse(RunnerStorage.getItem('milkfrog-kangaroo-count-v1'));
      return { fanRewardClaimed:record.fanRewardClaimed===true,ownedCharacters:ownership(record.ownedCharacters,paidCharacters),ownedPursuers:ownership(record.ownedPursuers,paidPursuers),coins: record.coins, whale: record.whale === true, niulai:record.niulai===true, bear:record.polarbear===true, mounts:managed?record.mounts:oldMounts===null?10:oldMounts, managed:managed,sausages:Number.isSafeInteger(record.sausages)&&record.sausages>=0?record.sausages:0 };
    } catch (ignored) { return null; }
  }
  function refresh() {
    var latest = read();
    if (latest !== null) { fanRewardClaimed=latest.fanRewardClaimed===true;ownedCharacters=latest.ownedCharacters||[];ownedPursuers=latest.ownedPursuers||[];saved = latest.coins; whaleOwned = latest.whale; niulaiOwned=latest.niulai===true;bearOwned=latest.bear===true; mountCount=latest.mounts; mountManaged=latest.managed;sausageCount=latest.sausages; }
  }
  function balance() { return Math.min(Number.MAX_SAFE_INTEGER, saved + pending); }
  function notify() { listeners.forEach(function (fn) { fn(balance()); }); }
  function cancelSave() {
    if (timer !== null) { clearTimeout(timer); timer = null; }
  }
  function save(coins, whale, mounts, unlock, sausages) {
    // Balance and unlock share one record, so a failed write cannot charge without unlocking.
    var record={coins:coins,whale:whale,sausages:sausages===undefined?sausageCount:sausages};if(fanRewardClaimed||unlock==='fanReward')record.fanRewardClaimed=true;if(mounts!==undefined||mountManaged)record.mounts=mounts===undefined?mountCount:mounts;
    if(niulaiOwned||unlock==='niulai')record.niulai=true;if(bearOwned||unlock==='polarbear')record.polarbear=true;
    var characters=ownedCharacters.slice(),pursuers=ownedPursuers.slice();
    if(paidCharacters.indexOf(unlock)!==-1&&characters.indexOf(unlock)===-1)characters.push(unlock);
    if(paidPursuers.indexOf(unlock)!==-1&&pursuers.indexOf(unlock)===-1)pursuers.push(unlock);
    if(characters.length)record.ownedCharacters=characters;if(pursuers.length)record.ownedPursuers=pursuers;
    RunnerStorage.setItem(KEY, JSON.stringify(record));
    fanRewardClaimed=record.fanRewardClaimed===true;ownedCharacters=characters;ownedPursuers=pursuers;
    niulaiOwned=record.niulai===true;bearOwned=record.polarbear===true;
    if(record.mounts!==undefined){mountCount=record.mounts;mountManaged=true;}
    sausageCount=record.sausages;saved = coins; whaleOwned = whale; pending = 0; cancelSave();
  }
  function ownsCharacter(id) { return true; }
  function characterPrice(id) { return id==='milkfrog'||id==='birthday'?0:paidCharacters.indexOf(id)!==-1||id==='niulai'?1000:id==='whale'?100:null; }
  function ownsPursuer(id){return true;}
  function pursuerPrice(id){return id==='blacksea'?0:paidPursuers.indexOf(id)!==-1?1000:null;}
  function flush() {
    cancelSave();
    if (!pending||reviveInventoryTask) return;
    // Merge only new pickups, never the whole run or a stale tab's total.
    refresh();
    try { save(balance(), whaleOwned); }
    catch (ignored) { /* Keep unsaved pickups in memory for the next attempt. */ }
    notify();
  }
  refresh();
  window.addEventListener('storage', function (event) {
    if (event.key !== KEY && event.key !== LEGACY_KEY && event.key !== null) return;
    refresh();
    notify();
  });
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', function () { if (document.hidden) flush(); });
  function sausageTransaction(delta,cost){
    if(reviveInventoryTask||mountPurchaseTask||(typeof purchasePending!=='undefined'&&purchasePending))return Promise.resolve({ok:false,reason:'busy'});
    refresh();var previous=sausageCount;
    if(previous+delta<0)return Promise.resolve({ok:false,reason:'stock'});
    if(!Number.isSafeInteger(previous+delta))return Promise.resolve({ok:false,reason:'limit'});
    if(balance()<cost)return Promise.resolve({ok:false,reason:'funds'});
    try{save(balance()-cost,whaleOwned,undefined,undefined,previous+delta);}catch(e){return Promise.resolve({ok:false,reason:'storage'});}
    var persist=window.RunnerStorage&&typeof window.RunnerStorage.flush==='function'?window.RunnerStorage.flush():Promise.resolve();
    reviveInventoryTask=persist.then(function(){reviveInventoryTask=null;notify();return {ok:true};},function(){
      var refund=Math.min(Number.MAX_SAFE_INTEGER,balance()+cost);
      try{save(refund,whaleOwned,undefined,undefined,previous);}catch(e){saved=refund;pending=0;sausageCount=previous;}
      reviveInventoryTask=null;notify();return {ok:false,reason:'storage'};
    });notify();return reviveInventoryTask;
  }
  window.RunnerCoinWallet = {
    balance: balance,
    fanRewardClaimed:function(){refresh();return fanRewardClaimed;},
    claimFanReward:function(){
      if(mountPurchaseTask||reviveInventoryTask)return {ok:false,reason:'busy'};
      refresh();if(fanRewardClaimed)return {ok:false,reason:'claimed'};
      if(balance()>Number.MAX_SAFE_INTEGER-3000)return {ok:false,reason:'limit'};
      try{save(balance()+3000,whaleOwned,undefined,'fanReward');}catch(e){return {ok:false,reason:'storage'};}
      notify();if(window.RunnerStorage&&typeof window.RunnerStorage.flush==='function')window.RunnerStorage.flush().catch(function(){});
      return {ok:true};
    },
    sausageCount:function(){return sausageCount;},
    buySausage:function(){return sausageTransaction(1,1000);},
    consumeSausage:function(){return sausageTransaction(-1,0);},
    buyAndConsumeSausage:function(){return sausageTransaction(0,1000);},
    ownsCharacter: ownsCharacter,
    ownsPursuer:ownsPursuer,pursuerPrice:pursuerPrice,
    buyPursuer:function(id){
      if(mountPurchaseTask||reviveInventoryTask)return {ok:false,reason:'busy'};
      var price=pursuerPrice(id);if(price===null)return {ok:false,reason:'invalid'};
      refresh();if(ownsPursuer(id)){notify();return {ok:true};}
      if(balance()<price){notify();return {ok:false,reason:'funds'};}
      try{save(balance()-price,whaleOwned,undefined,id);}catch(e){notify();return {ok:false,reason:'storage'};}
      notify();return {ok:true};
    },
    characterPrice: characterPrice,
    ownsMount:function(id){return true;},
    mountPrice:function(id){return id==='pup'?0:id==='polarbear'?1000:null;},
    buyMountAppearance:function(id){
      if(mountPurchaseTask||reviveInventoryTask)return {ok:false,reason:'busy'};
      if(id!=='pup'&&id!=='polarbear')return {ok:false,reason:'invalid'};
      refresh();if(id==='pup'||bearOwned)return {ok:true};
      if(balance()<1000)return {ok:false,reason:'funds'};
      try{save(balance()-1000,whaleOwned,undefined,'polarbear');}catch(ignored){return {ok:false,reason:'storage'};}
      notify();return {ok:true};
    },
    hasMountInventory: function(){return mountManaged;},
    mountCount: function(){return mountCount-(mountPurchaseTask?1:0);},
    consumeMount: function(){
      if(mountPurchaseTask||reviveInventoryTask)return false;refresh();if(!mountManaged||mountCount<=0)return false;
      try{save(balance(),whaleOwned,mountCount-1);}catch(ignored){return false;}notify();return true;
    },
    buyMount: function(){
      if(reviveInventoryTask)return Promise.resolve({ok:false,reason:'busy'});if(mountPurchaseTask)return mountPurchaseTask;
      if(typeof purchasePending!=='undefined'&&purchasePending)return Promise.resolve({ok:false,reason:'busy'});
      refresh();if(balance()<100){notify();return Promise.resolve({ok:false,reason:'funds'});}
      if(mountCount===Number.MAX_SAFE_INTEGER)return Promise.resolve({ok:false,reason:'limit'});
      var previous=mountCount;
      try{save(balance()-100,whaleOwned,previous+1);}catch(ignored){notify();return Promise.resolve({ok:false,reason:'storage'});}
      var persist=window.RunnerStorage&&typeof window.RunnerStorage.flush==='function'?window.RunnerStorage.flush():Promise.resolve();
      mountPurchaseTask=persist.then(function(){mountPurchaseTask=null;notify();return {ok:true};},function(){
        var refund=Math.min(Number.MAX_SAFE_INTEGER,balance()+100);
        try{save(refund,whaleOwned,previous);}catch(ignored){saved=refund;pending=0;mountCount=previous;}
        mountPurchaseTask=null;notify();return {ok:false,reason:'storage'};
      });notify();return mountPurchaseTask;
    },
    buyCharacter: function (id) {
      if(mountPurchaseTask||reviveInventoryTask)return {ok:false,reason:'busy'};
      var price = characterPrice(id);
      if (price === null) return { ok: false, reason: 'invalid' };
      refresh();
      if (ownsCharacter(id)) { notify(); return { ok: true }; }
      if (balance() < price) { notify(); return { ok: false, reason: 'funds' }; }
      try { save(balance() - price, id==='whale'||whaleOwned, undefined, id); }
      catch (ignored) { notify(); return { ok: false, reason: 'storage' }; }
      notify();
      return { ok: true };
    },
    add: function (count) {
      if (!Number.isSafeInteger(count) || count <= 0) return;
      pending = Math.min(Number.MAX_SAFE_INTEGER - saved, pending + count);
      notify();
      // Batch writes while collecting a line of coins; menus and page exits flush immediately.
      if (timer === null) timer = setTimeout(flush, 1000);
    },
    flush: flush,
    subscribe: function (fn) { listeners.push(fn); fn(balance()); }
  };
}());
