(function(){
'use strict';
// Recorded effects (Kenney and user-supplied jump); see assets/audio/SOURCES.md. Fetch once, decode once.
var ctx,master,buffers={},voices=[],last={},coinStep=0,pending={};
var music=null,musicGain=null,musicWanted=false,musicKey='music';
var musicFiles={music:'assets/audio/parkour-heartbeat.mp3',music_teio:'assets/audio/teio-theme.mp3',music_sedan:'assets/audio/road-king-theme.mp3'};
function musicSelect(id){
 var next=id==='teio'?'music_teio':id==='sedan'?'music_sedan':'music';if(next===musicKey)return;
 var resume=musicWanted;musicPause();musicKey=next;if(music){music.src=musicFiles[musicKey];music.currentTime=0;}if(resume)musicPlay(true);
}
function musicPause(){musicWanted=false;if(music)music.pause();}
function musicPlay(restart){
 unlock();if(!ctx||!window.Audio)return;
 try{
  if(!music){music=new window.Audio(musicFiles[musicKey]);music.loop=true;music.preload='metadata';musicGain=ctx.createGain();musicGain.gain.value=.1232;ctx.createMediaElementSource(music).connect(musicGain);musicGain.connect(ctx.destination);}
  if(restart)music.currentTime=0;musicWanted=true;
  if(!document.hidden){var p=music.play();if(p)p.catch(function(){});}
 }catch(e){}
}
var names=['jump','roll','hit','coin'];
function load(name){
 if(pending[name])return pending[name];
 return pending[name]=fetch('assets/audio/'+name+'.wav?v=20260930-d2-coin-47').then(function(r){if(!r.ok)throw new Error('audio');return r.arrayBuffer();}).catch(function(){delete pending[name];return null;});
}
names.forEach(load);
function decode(name){
 if(buffers[name])return;
 load(name).then(function(bytes){if(bytes)return ctx.decodeAudioData(bytes.slice(0));}).then(function(b){if(b)buffers[name]=b;}).catch(function(){});
}
function unlock(){
 try{
  if(!ctx){var Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;ctx=new Audio();master=ctx.createGain();master.gain.value=.325;master.connect(ctx.destination);names.forEach(decode);}
  if(ctx.state==='suspended')ctx.resume().catch(function(){});
 }catch(e){}
}
function stop(){voices.slice().forEach(function(s){try{s.stop();}catch(e){}});voices=[];last={};coinStep=0;}
function play(name,strong){
 if(!ctx||ctx.state!=='running'||document.hidden||!buffers[name])return;
 var now=ctx.currentTime,gap=name==='coin'?.08:.09;
 if(last[name]!==undefined&&now-last[name]<gap)return;
 if(name==='coin'){coinStep=last.coin!==undefined&&now-last.coin<.45?(coinStep+1)%5:0;}
 last[name]=now;
 if(voices.length>=8){try{voices.shift().stop();}catch(e){}}
 var source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffers[name];source.playbackRate.value=1;gain.gain.value=name==='hit'?(strong?1:.65):1;
 source.connect(gain);gain.connect(master);voices.push(source);
 source.onended=function(){var i=voices.indexOf(source);if(i>=0)voices.splice(i,1);source.disconnect();gain.disconnect();};source.start();
}
window.addEventListener('pointerdown',unlock,{passive:true});window.addEventListener('touchstart',unlock,{passive:true});window.addEventListener('keydown',unlock);
document.addEventListener('visibilitychange',function(){if(document.hidden){stop();if(music)music.pause();}else if(musicWanted)musicPlay(false);});
window.addEventListener('pagehide',musicPause);
window.RunnerSound={unlock:unlock,play:play,stop:stop,musicPlay:musicPlay,musicPause:musicPause,musicSelect:musicSelect};
})();
