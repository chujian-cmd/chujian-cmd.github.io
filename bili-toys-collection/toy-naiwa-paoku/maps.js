(function(){
'use strict';
var definitions=[
 {id:'town',name:'奶油小镇',note:'熟悉的薄荷色街道',sky:[[0x83bddf,0xdef0ea,0xfff9eb,0xffedb2],[0xa8bcdf,0xffdfc2,0xfff0df,0xffdc9b],[0xb4b1d9,0xf1dce9,0xfff3f0,0xffe7c5]],colors:{}},
 {id:'sakura',name:'樱花小镇',note:'樱花庭院、花树与小门楼',sky:[[0xaccde9,0xffe4ed,0xfffaf3,0xffedbf],[0xbcc3e8,0xf9dfeb,0xfff7fa,0xffdfb6]],colors:{0xc6dec9:0xe8dccf,0xeee2c9:0xf4e8df,0xb3beb2:0xc6b9bd,0x8faaa0:0xc6a6b0,0xc4dfca:0xe5bfd1,0xb2cdb9:0xc6a9be,0xffdfac:0xf4cad8,0xb4dfd6:0xd4dcf2,0xddc8e5:0xe7d3ec,0xf2baa8:0xf3d9c4,0xa8d8b2:0xf2b0cd,0xefc0c2:0xffc9de,0xfaf4df:0xfffaf3,0xb7c8ba:0xc5b5c9}},
 {id:'snow',name:'雪境铁路',note:'木屋、雪松与覆雪铁路',sky:[[0x91b9d8,0xe1eef4,0xffffff,0xffedc8],[0xadbfdc,0xe8edf6,0xf8fbff,0xffe8c4]],colors:{0xc6dec9:0xe3edf2,0xeee2c9:0xd4e1e9,0xb3beb2:0xa7bdcb,0x8faaa0:0x8ba9bb,0xc4dfca:0xd8e5ef,0xb2cdb9:0x9eb5ca,0xffdfac:0xc6daec,0xb4dfd6:0xb3d2d9,0xddc8e5:0xcdcfe3,0xf2baa8:0xdfc9c3,0xa8d8b2:0xf0f6f6,0xefc0c2:0xdceaf4,0xfaf4df:0xf8fcff,0xb7c8ba:0xf5faff,0xffefd6:0xf5faff}},
 {id:'sunset',name:'落日街区',note:'货运仓库、站台与暖金夕阳',sky:[[0xb19bc9,0xffcead,0xffe4ca,0xffcc80],[0x9fa0c9,0xf0bfae,0xffdfd1,0xffd58e]],colors:{0xc6dec9:0xdfc5ae,0xeee2c9:0xe9ceb3,0xb3beb2:0xbaaaa7,0x8faaa0:0xaf9d94,0xc4dfca:0xd6b4a2,0xb2cdb9:0xb89891,0xffdfac:0xf0c797,0xb4dfd6:0xc4c5d8,0xddc8e5:0xcab5d6,0xf2baa8:0xeab29a,0xa8d8b2:0xd5ba86,0xefc0c2:0xe2a3a4,0xfaf4df:0xffedd6,0xb7c8ba:0xb9a7a2}}
];
var selected='town',adapter=null,opened=false,key='milkfrog-map-v1';try{var saved=RunnerStorage.getItem(key);if(definitions.some(function(d){return d.id===saved;}))selected=saved;}catch(e){}
var $=function(id){return document.getElementById(id);},dialog=$('maps-dialog'),canvas=$('maps-canvas'),button=$('map-button'),close=$('maps-close'),cards=Array.prototype.slice.call(document.querySelectorAll('[data-map]'));
function current(){return definitions.filter(function(d){return d.id===selected;})[0];}
function paint(){cards.forEach(function(b){var active=b.getAttribute('data-map')===selected;b.setAttribute('aria-pressed',active?'true':'false');b.querySelector('.map-choice').textContent=active?'使用中':'切换地图';});}
function resize(){if(canvas)canvas.style.transform='translate(-50%,-50%) scale('+Math.min(innerWidth/720,innerHeight/1280)+')';}
function hide(focus){opened=false;if(dialog)dialog.hidden=true;$('game').setAttribute('data-map-page','false');if(focus&&button.focus)button.focus();}
function choose(id){if(!definitions.some(function(d){return d.id===id;})||!adapter||!adapter.canOpen())return false;selected=id;try{RunnerStorage.setItem(key,id);}catch(e){}adapter.select(current());paint();return true;}
if(button)button.onclick=function(){if(!adapter||!adapter.canOpen())return;opened=true;dialog.hidden=false;$('game').setAttribute('data-map-page','true');paint();resize();var active=cards.filter(function(b){return b.getAttribute('data-map')===selected;})[0];if(active)active.focus();};
if(close)close.onclick=function(){hide(true);};cards.forEach(function(b){b.onclick=function(){choose(b.getAttribute('data-map'));};});
document.addEventListener('keydown',function(e){if(!opened)return;if(e.key==='Escape'){e.preventDefault();e.stopPropagation();hide(true);}else if(e.key==='Tab'){var list=cards.concat([close]),i=list.indexOf(document.activeElement);e.preventDefault();list[(i+(e.shiftKey?-1:1)+list.length)%list.length].focus();}},true);
window.addEventListener('resize',resize);resize();paint();
window.RunnerMaps={current:current,choose:choose,isOpen:function(){return opened;},close:function(){hide(false);},connect:function(a){adapter=a;a.select(current());}};
}());
