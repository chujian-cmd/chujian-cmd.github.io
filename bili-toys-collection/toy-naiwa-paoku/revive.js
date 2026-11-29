(function(){
'use strict';
var $=function(id){return document.getElementById(id);},wallet=window.RunnerCoinWallet;
var mode='',remaining=0,busy=false,accept=null,decline=null,resume=null;
function focus(node){if(node&&node.focus)try{node.focus({preventScroll:true});}catch(e){node.focus();}}
function paint(){
 $('revive-timer').textContent=Math.ceil(remaining);
 $('revive-stock').textContent=wallet.sausageCount();
 $('revive-yes').disabled=busy;$('revive-no').disabled=busy;$('revive-close').disabled=busy;
 $('revive-yes').textContent=busy?'正在保存…':mode==='buy'?'1000 金币购买并复活':'复活';
 $('revive-question').textContent=mode==='buy'?'复活券不足，是否花费 1000 金币购买并复活？':'是否消耗 1 张复活券复活？';
}
function finish(){if(busy||!mode)return;mode='';$('revive-dialog').hidden=true;var fn=decline;accept=decline=null;if(fn)fn();}
function spend(purchase){
 if(busy||!mode)return;busy=true;paint();$('revive-status').textContent='';
 var action=purchase?wallet.buyAndConsumeSausage():wallet.consumeSausage();
 action.then(function(result){busy=false;
  if(result.ok){mode='';$('revive-dialog').hidden=true;var fn=accept;accept=decline=null;if(fn)fn();return;}
  if(result.reason==='stock'){mode='buy';}
  else $('revive-status').textContent=result.reason==='funds'?'金币不足，可关闭弹窗进入结算。':result.reason==='busy'?'正在保存，请稍后重试。':'保存失败，未消耗道具或金币，请重试。';
  paint();focus($('revive-yes'));
 });
}
$('revive-yes').addEventListener('click',function(){if(mode==='buy')spend(true);else if(wallet.sausageCount()>0)spend(false);else{mode='buy';paint();focus($('revive-yes'));}});
$('revive-no').addEventListener('click',finish);$('revive-close').addEventListener('click',finish);
$('revive-dialog').addEventListener('keydown',function(e){e.stopPropagation();if(e.key==='Escape'){e.preventDefault();finish();}if(e.key==='Tab'){e.preventDefault();var controls=[$('revive-close'),$('revive-yes'),$('revive-no')].filter(function(n){return !n.disabled;}),i=controls.indexOf(document.activeElement);if(controls.length)focus(controls[(i+(e.shiftKey?-1:1)+controls.length)%controls.length]);}});
function resize(){ $('revive-canvas').style.transform='translate(-50%,-50%) scale('+Math.min(innerWidth/720,innerHeight/1280)+')'; }
window.addEventListener('resize',resize);resize();
window.RunnerRevive={
 offer:function(onAccept,onDecline){mode='offer';remaining=10;busy=false;accept=onAccept;decline=onDecline;$('revive-status').textContent='';$('revive-dialog').hidden=false;paint();focus($('revive-yes'));},
 countdown:function(onResume){resume=onResume;remaining=3;$('revive-countdown').hidden=false;$('revive-number').textContent='3';},
 tick:function(dt){if(document.hidden)return;if(mode&&!busy){remaining=Math.max(0,remaining-dt);paint();if(remaining<=0)finish();}else if(resume){remaining=Math.max(0,remaining-dt);$('revive-number').textContent=Math.max(1,Math.ceil(remaining));if(remaining<=0){$('revive-countdown').hidden=true;var fn=resume;resume=null;fn();}}},
 active:function(){return !!mode||!!resume;}
};
})();
