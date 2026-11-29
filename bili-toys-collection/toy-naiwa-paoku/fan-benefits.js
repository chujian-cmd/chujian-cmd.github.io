(function(){
 'use strict';
 // Fill with the publishing author's B站 UID; never guess the reward target.
 var AUTHOR_UID='3546768352479488';
 var follow=document.getElementById('fan-benefits-follow');
 var button=document.getElementById('fan-benefits-button'),dialog=document.getElementById('fan-benefits-dialog'),claim=document.getElementById('fan-benefits-claim'),message=document.getElementById('fan-benefits-message'),close=document.getElementById('fan-benefits-close'),busy=false,opened=false,op=0;
 function text(value){message.textContent=value;}
 function hide(){opened=false;op++;busy=false;follow.disabled=false;dialog.hidden=true;document.getElementById('game').setAttribute('data-fan-benefits','false');if(!button.hidden)button.focus();else document.getElementById('start').focus();}
 function timed(p){return new Promise(function(resolve,reject){var timer=setTimeout(function(){reject(Error('timeout'));},10000);Promise.resolve(p).then(function(v){clearTimeout(timer);resolve(v);},function(e){clearTimeout(timer);reject(e);});});}
 function paint(){var owned=RunnerCoinWallet.fanRewardClaimed();follow.hidden=true;claim.hidden=owned;claim.disabled=owned;claim.textContent=owned?'已领取':'领取 3000 金币';text(owned?'你已经领取过粉丝福利啦！':'点击即可领取 3000 金币，每个账号限领一次。');}
 button.onclick=function(){if(button.hidden)return;opened=true;dialog.hidden=false;document.getElementById('game').setAttribute('data-fan-benefits','true');paint();close.focus();};
 close.onclick=hide;
 follow.onclick=function(){
   if(busy)return;
   if(!/^\d+$/.test(AUTHOR_UID)){text('请点击游戏页面的作者头像，进入主页关注，然后返回领取。');return;}
   var api=window.toy;
   if(!api||typeof api.navigate!=='function'||(window.RunnerStorageStatus&&RunnerStorageStatus.preview)){text('请在 B站正式游戏页面打开作者主页关注。');return;}
   text('进入作者主页关注后，返回这里点击领取。');
   // Call navigate directly from the click to retain the required user gesture.
   try{timed(api.navigate({type:'space',id:AUTHOR_UID})).catch(function(){if(opened)text('打开主页失败，请点击游戏页面的作者头像关注后再领取。');});}
   catch(e){text('打开主页失败，请点击游戏页面的作者头像关注后再领取。');}
 };
 claim.onclick=function(){
   if(busy||RunnerCoinWallet.fanRewardClaimed())return;
   busy=true;claim.disabled=true;claim.textContent='正在领取…';
   var reward=RunnerCoinWallet.claimFanReward();
   if(reward.ok){button.hidden=true;claim.hidden=true;follow.hidden=true;text('领取成功！3000 金币已到账。');}
   else{text(reward.reason==='claimed'?'你已经领取过粉丝福利啦！':reward.reason==='busy'?'请稍候再领取。':'领取失败，请稍后重试。');}
   busy=false;var owned=RunnerCoinWallet.fanRewardClaimed();claim.hidden=owned;claim.disabled=owned;claim.textContent=owned?'已领取':'领取 3000 金币';
 };
 document.addEventListener('keydown',function(e){if(!opened)return;if(e.key==='Escape'){e.preventDefault();e.stopPropagation();hide();}else if(e.key==='Tab'){e.preventDefault();var items=[close,follow,claim].filter(function(b){return !b.hidden&&!b.disabled;}),i=items.indexOf(document.activeElement);items[(i+(e.shiftKey?-1:1)+items.length)%items.length].focus();}},true);
 RunnerCoinWallet.subscribe(function(){if(RunnerCoinWallet.fanRewardClaimed()){button.hidden=true;claim.hidden=true;follow.hidden=true;}});
 window.RunnerFanBenefits={isOpen:function(){return opened;},close:hide};
}());
