(function () {
  'use strict';
  var wallet=window.RunnerCoinWallet;
  var appearanceKey='milkfrog-mount-appearance-v1',appearance='pup';
  try{if(RunnerStorage.getItem(appearanceKey)==='polarbear'&&wallet.ownsMount('polarbear'))appearance='polarbear';}catch(ignored){}
  var KEY = 'milkfrog-kangaroo-count-v1', count = 10, used = false, storageWritable = true;
  function parse(value) {
    if (typeof value !== 'string' || !/^\d+$/.test(value)) return null;
    var number = Number(value);
    return Number.isSafeInteger(number) && number >= 0 ? number : null;
  }
  function read() {
    try { return parse(RunnerStorage.getItem(KEY)); } catch (ignored) { return null; }
  }
  function save() {
    try { RunnerStorage.setItem(KEY, String(count)); } catch (ignored) { storageWritable = false; }
  }
  var saved = read();
  if (saved !== null) count = saved;
  else save();
  function consume() {
    if (used) return false;
    if(wallet&&wallet.hasMountInventory()){if(!wallet.consumeMount())return false;used=true;return true;}
    // Refresh before spending in case another open game tab already used one.
    var latest = storageWritable ? read() : null;
    if (latest !== null) count = latest;
    if (count <= 0) return false;
    count--;
    used = true;
    save();
    return true;
  }
  window.addEventListener('storage', function (event) {
    if (event.key !== KEY) return;
    var next = parse(event.newValue);
    if (next !== null) count = next;
  });
  window.MountInventory = {
    appearance:function(){return appearance;},
    icon:function(){return appearance==='polarbear'?'assets/ui/polar-bear-angle45-256.png':'assets/ui/pup-angle45-256.png';},
    setAppearance:function(id){if((id!=='pup'&&id!=='polarbear')||!wallet.ownsMount(id))return false;try{RunnerStorage.setItem(appearanceKey,id);}catch(ignored){return false;}appearance=id;return true;},
    beginRun: function () { used = false; },
    remaining: function () { return wallet&&wallet.hasMountInventory()?wallet.mountCount():count; },
    usedThisRun: function () { return used; },
    available: function () { return this.remaining() > 0 && !used; },
    consume: consume
  };
}());
