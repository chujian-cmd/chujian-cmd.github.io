(function () {
  'use strict';
  var KEY='milkfrog_save_v1',BACKUP='milkfrog-toy-backup-v1',MIGRATED='milkfrog-toy-migrated-v1';
  var keys=['milkfrog-wallet-v2','milkfrog-coins-v1','milkfrog-best','milkfrog-character-v1','milkfrog-kangaroo-count-v1','milkfrog-mount-appearance-v1','milkfrog-pursuer-v1','milkfrog-map-v1','milkfrog-quality-v1'];
  var cache={},sdk=null,previewMode=false,base=null,owner=null,dirty=false,task=null,revision=0,retryTimer=null,blockedUntil=0,backoff=0;
  function localGet(k){try{return localStorage.getItem(previewMode?'milkfrog-toy-preview-v1:'+k:k);}catch(e){return null;}}
  function localSet(k,v){try{localStorage.setItem(previewMode?'milkfrog-toy-preview-v1:'+k:k,v);return true;}catch(e){return false;}}
  function copy(value){var wallet=value&&value['milkfrog-wallet-v2'];if(wallet!==undefined){var w=JSON.parse(wallet);if(!w||!Number.isSafeInteger(w.coins)||w.coins<0)throw Error('钱包存档异常，请重试');['mounts','sausages'].forEach(function(k){if(w[k]!==undefined&&(!Number.isSafeInteger(w[k])||w[k]<0))throw Error('道具存档异常，请重试');});}var out={};keys.forEach(function(k){if(value&&typeof value[k]==='string')out[k]=value[k];});return out;}
  function parse(raw){var r=typeof raw==='string'?JSON.parse(raw):raw;if(!r||r.version!==1||typeof r.revision!=='string'||!r.data||typeof r.data!=='object'||Array.isArray(r.data))throw Error('云存档格式异常，请重试');return r;}
  function status(saved,error){
    window.RunnerStorageStatus={saved:saved,cloud:!!sdk,preview:previewMode,error:error||null};
  }
  function backupKey(){return owner?BACKUP+'-'+owner:BACKUP;}
  function backup(){localSet(backupKey(),JSON.stringify({version:1,owner:owner,base:base,dirty:dirty,data:cache}));}
  function timed(p,ms){return new Promise(function(resolve,reject){var t=setTimeout(function(){reject(Error('云存档读取超时，请重试'));},ms);Promise.resolve(p).then(function(v){clearTimeout(t);resolve(v);},function(e){clearTimeout(t);reject(e);});});}
  function retryAfter(error){backoff=Math.min(backoff?backoff*2:30000,300000);blockedUntil=Date.now()+backoff;status(false,error&&Number(error.code)===307044?'请求较多，请稍后重试':'云存档保存失败');if(retryTimer===null)retryTimer=setTimeout(function(){retryTimer=null;if(!document.hidden)flush().catch(function(){});},backoff);}
  function flush(){
    if(!sdk||!dirty)return task||Promise.resolve();
    if(task)return task.then(function(){return dirty?flush():undefined;});
    if(Date.now()<blockedUntil)return Promise.reject(Error('请稍后重试云存档'));
    var change=revision,record={version:1,revision:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),data:copy(cache)},items={};items[KEY]=JSON.stringify(record);
    // Writes are not timed out: a late successful write must not race a retry.
    task=Promise.resolve().then(function(){return sdk.setCloudStorage(items);}).then(function(){
      base=record.revision;dirty=revision!==change;task=null;backoff=0;blockedUntil=0;if(retryTimer!==null){clearTimeout(retryTimer);retryTimer=null;}backup();status(!dirty);return dirty?flush():undefined;
    },function(e){task=null;backup();retryAfter(e);throw e;});
    return task;
  }
  window.RunnerStorage={
    getItem:function(k){return Object.prototype.hasOwnProperty.call(cache,k)?cache[k]:null;},
    setItem:function(k,v){if(keys.indexOf(k)<0)throw Error('Unknown save key');v=String(v);if(cache[k]===v)return;if(!sdk){localStorage.setItem(previewMode?'milkfrog-toy-preview-v1:'+k:k,v);cache[k]=v;return;}cache[k]=v;dirty=true;revision++;backup();status(false);},
    flush:flush
  };
  function readySDK(){return new Promise(function(resolve,reject){if(window.toy){resolve(window.toy);return;}var script=document.getElementById('toy-sdk');if(!script){reject(Error('B站存档接口未加载'));return;}var timer=setTimeout(function(){finish(Error('B站接口加载超时，请重试'));},10000);function finish(e){clearTimeout(timer);script.removeEventListener('load',loaded);script.removeEventListener('error',failed);if(e)reject(e);else resolve(window.toy);}function loaded(){finish(window.toy?null:Error('B站存档接口不可用'));}function failed(){finish(Error('B站接口加载失败，请重试'));}script.addEventListener('load',loaded);script.addEventListener('error',failed);});}
  window.RunnerStorageReady=Promise.resolve().then(function(){
    if(/^(localhost|127\.0\.0\.1|\[?::1\]?)$/.test(window.location.hostname)&&window.parent===window){keys.forEach(function(k){var v=localGet(k);if(v!==null)cache[k]=v;});status(true);return;}
    return readySDK().then(function(api){if(typeof api.getCloudStorage!=='function'||typeof api.setCloudStorage!=='function'||typeof api.isSupport!=='function')throw Error('当前B站版本不支持云存档');return timed(Promise.all([api.isSupport('getCloudStorage'),api.isSupport('setCloudStorage')]),10000).then(function(s){if(!s.every(function(v){return v===true;}))throw Error('请在支持云存档的B站页面打开');sdk=api;return typeof api.getUserProfile==='function'?timed(api.getUserProfile(),10000).catch(function(){return null;}):null;});}).then(function(profile){owner=profile&&typeof profile.toyOpenId==='string'?profile.toyOpenId:null;return timed(sdk.getCloudStorage([KEY]),12000);}).then(function(items){
      if(!items||typeof items!=='object'||Array.isArray(items))throw Error('云存档返回异常，请重试');
      var raw=items[KEY],savedBackup=null;try{savedBackup=JSON.parse(localGet(backupKey()));}catch(e){}
      if(raw!==undefined&&raw!==null){var cloud=parse(raw);cache=copy(cloud.data);base=cloud.revision;
        // Only replay pending local changes for the same account and exact cloud base.
        if(savedBackup&&savedBackup.owner===owner&&savedBackup.dirty===true&&savedBackup.base===base){cache=copy(savedBackup.data);dirty=true;}
        if(savedBackup&&savedBackup.dirty&&!dirty)localSet(backupKey()+'-conflict',JSON.stringify(savedBackup));localSet(MIGRATED,'1');backup();status(!dirty);if(dirty)return flush();return;
      }
      if(owner&&savedBackup&&savedBackup.owner===owner&&savedBackup.dirty&&savedBackup.base===null){cache=copy(savedBackup.data);dirty=true;}
      else if(localGet(MIGRATED)!=='1'){keys.forEach(function(k){var v=localGet(k);if(v!==null)cache[k]=v;});dirty=Object.keys(cache).length>0;}
      if(dirty)return flush().then(function(){localSet(MIGRATED,'1');});
      localSet(MIGRATED,'1');backup();status(true);
    }).catch(function(e){
      // The official preview host may complete the SDK handshake without a Toy ID.
      // Only this specific missing-host-identity error can use an isolated preview save.
      if(!/toy id not available on host/i.test(String(e&&e.message||e)))throw e;
      sdk=null;owner=null;base=null;dirty=false;previewMode=true;cache={};
      keys.forEach(function(k){var v=localGet(k);if(v!==null)cache[k]=v;});status(true);
    });
  });
  function finish(){if(window.RunnerCoinWallet)window.RunnerCoinWallet.flush();flush().catch(function(){});}
  window.addEventListener('pagehide',finish);document.addEventListener('visibilitychange',function(){if(document.hidden)finish();else if(dirty&&Date.now()>=blockedUntil)flush().catch(function(){});});

}());
