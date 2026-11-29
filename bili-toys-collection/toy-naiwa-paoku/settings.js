(function(){
 'use strict';
 var key='milkfrog-quality-v1',mode='auto',listeners=[],open=false;
 try{var saved=RunnerStorage.getItem(key);if(saved==='auto'||saved==='low'||saved==='high')mode=saved;}catch(e){}
 var opener=document.getElementById('settings-button'),dialog=document.getElementById('settings-dialog'),canvas=document.getElementById('settings-canvas'),close=document.getElementById('settings-close'),game=document.getElementById('game');
 var choices=['auto','low','high'].map(function(m){return document.getElementById('quality-'+m);});
 function paint(){choices.forEach(function(b,i){if(b)b.setAttribute('aria-pressed',['auto','low','high'][i]===mode?'true':'false');});}
 function resize(){if(canvas)canvas.style.transform='translate(-50%,-50%) scale('+Math.min(window.innerWidth/720,window.innerHeight/1280)+')';}
 function setMode(value){if(['auto','low','high'].indexOf(value)<0)return;mode=value;try{RunnerStorage.setItem(key,mode);}catch(e){}paint();listeners.forEach(function(fn){fn(mode);});}
 function hide(focus){open=false;if(dialog)dialog.hidden=true;if(game)game.setAttribute('data-settings','false');if(focus&&opener&&opener.focus)opener.focus();}
 if(opener)opener.onclick=function(){if(opener.hidden)return;open=true;dialog.hidden=false;game.setAttribute('data-settings','true');paint();resize();var active=document.getElementById('quality-'+mode);if(active&&active.focus)active.focus();};
 if(close)close.onclick=function(){hide(true);};
 choices.forEach(function(b,i){if(b)b.onclick=function(){setMode(['auto','low','high'][i]);};});
 document.addEventListener('keydown',function(e){if(!open)return;if(e.key==='Escape'){e.preventDefault();e.stopPropagation();hide(true);}else if(e.key==='Tab'){var list=choices.concat([close]),i=list.indexOf(document.activeElement),next=(i+(e.shiftKey?-1:1)+list.length)%list.length;e.preventDefault();list[next].focus();}},true);
 window.addEventListener('resize',resize);resize();paint();
 window.RunnerSettings={mode:function(){return mode;},setMode:setMode,isOpen:function(){return open;},close:function(){hide(false);},subscribe:function(fn){listeners.push(fn);}};
}());
