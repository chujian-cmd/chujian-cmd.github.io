(function(){
'use strict';
window.addEventListener('error',function(e){document.getElementById('toast').textContent='运行错误：'+e.message;});
var sound=window.RunnerSound||{unlock:function(){},play:function(){},stop:function(){},musicPlay:function(){},musicPause:function(){}};
var $=function(id){return document.getElementById(id);};
var canvas=$('world'),panel=$('panel'),start=$('start'),scene,camera,renderer,player,mixer,clips={},currentAction;
// One vertical controller handles jumps, roof landings and fast downward rolls.
var jumpTuning={height:3.4,duration:.86};
var rollDuration=.65,rollLowDuration=.62;
// Keep clearance above solid barriers; a longer view distance softens the downward angle.
var cameraBaseY=6.4,cameraAimY=1.6,cameraAimZ=-5,cameraZ=12.8;
var gravity=8*jumpTuning.height/(jumpTuning.duration*jumpTuning.duration);
var airborne=false,supportHeight=0,cameraLift=0,cameraSide=0,cameraJumpLift=0,shoeJumpCamera=false,shoeTakeoffY=0,roofHeight=4.6,rampLength=7,trainLengthScale=2.5,trainHalfLength=10,trainFront=10.5,trainRampEnd=17,trainCarSpacing=21;
var magnetVerticalRange=roofHeight+jumpTuning.height;
var actionName='Idle',actionFinished=false,queuedRoll=false,rootBone=null,jumpBase=-.5361688137054443,modelScale=2.15;
var mount=null,mountActive=false,mountSuspended=false,mountGrace=0,mountTap=0;
var mountInventory=window.MountInventory;
var homeScene=null,homeCameraBlend=0,homeCameraFrom=null,homeCameraRotation=null,sceneryStarts=[];
var state='loading',lane=1,py=0,vy=0,roll=0,time=0,distance=0,coins=0,speed=15,best=0,last=0,uiTime=0,spawn=0,raf=0;
var rows=[],decor=[],track=[],coinPool=[],obstaclePool=[],slowFrames=0,quality=1,loaded=false;
var settings=window.RunnerSettings||{mode:function(){return 'auto';},isOpen:function(){return false;},close:function(){},subscribe:function(){}};
var laneX=[-2.45,0,2.45],clock=0;
// Keep physics and saved/leaderboard scores in metres; convert all visible distances to km.
function formatDistance(metres){return (Math.floor(metres)/1000).toFixed(3);}
try{best=Number(RunnerStorage.getItem('milkfrog-best'))||0;}catch(e){}
var coinWallet=window.RunnerCoinWallet;
function showHomeWallet(){var total=coinWallet.balance();$('home-coins').textContent=total.toLocaleString('en-US');$('home-coins').style.fontSize=(total>=10000000000?12:total>=10000000?15:21)+'px';$('home-wallet').setAttribute('aria-label','\u7d2f\u8ba1\u91d1\u5e01 '+total);}
coinWallet.subscribe(showHomeWallet);
function fail(s){state='error';$('home-wallet').hidden=true;hidePause();panel.hidden=false;$('message').textContent=s;start.disabled=false;start.textContent='重新加载';}
if(!window.THREE){fail('渲染组件加载失败，请检查文件后重试。');start.onclick=function(){location.reload();};return;}
try{
renderer=new THREE.WebGLRenderer({canvas:canvas,antialias:false,alpha:false,powerPreference:'low-power'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.25));renderer.outputEncoding=THREE.sRGBEncoding;
scene=new THREE.Scene();scene.background=new THREE.Color(0xc5e9ef).convertSRGBToLinear();scene.fog=new THREE.Fog(scene.background,65,140);
camera=new THREE.PerspectiveCamera(48,1,.1,150);camera.position.set(0,cameraBaseY,cameraZ);camera.lookAt(0,cameraAimY,cameraAimZ);
scene.add(new THREE.HemisphereLight(0xddefff,0x7d8798,.8));var light=new THREE.DirectionalLight(0xffead0,.85);light.position.set(-8,15,4);scene.add(light);
}catch(e){fail('此设备暂时无法创建 WebGL 画面，请尝试开启硬件加速或更换浏览器。');start.onclick=function(){location.reload();};return;}
// Casual palette: cream streets, mint trains, peach buildings and coral hazards.
var casualColors={
  0x647782:0xc6dec9,0x677985:0xeee2c9,0x425968:0xb3beb2,0x886953:0x8faaa0,
  0xa4c9d6:0xfaf4df,0x8faaa9:0xffefd6,0xffb923:0xf2bd70,0xb96e56:0xc4dfca,
  0xe1b087:0xf7efda,0x955547:0xb2cdb9,0xe5bd89:0xffdfac,0x81b5c0:0xb4dfd6,
  0xc4a1a0:0xddc8e5,0xd99677:0xf2baa8,0x52677b:0xb7c8ba,0xe8d8b9:0xfff5df,
  0x43576a:0x7caaa9,0x4d839c:0xa4ccd1,0xdde1d7:0xfffae9,0xe9d9bd:0xfff3db,
  0x972a30:0x86aaa0,0xb52f31:0x86aaa0,0xff9b20:0xffd697,0xa83030:0x83a69b,
  0xc92e35:0xe9ad94,0xa72432:0xd59883,0x682c38:0x9d9d8a,0x113c61:0x6ca89f,
  0x24556a:0xaccbc1,0x24455d:0xaccbc1,0x4c7790:0xc4ddd1,0x17283c:0xa4bdb5,
  0x283849:0x91ada2,0x657d8b:0xe0d5bd,0xc4dce0:0xfff3dc,0x247b9e:0x8acbb7,
  0x213e55:0x699b9c,0x53a9bb:0xb9e1dd,0xf3c43e:0xf4c78f,0x3b6f88:0x98c5b6,
  0x374351:0x93ada1,0xd64b35:0xeea389,0xf6cf64:0xffebba,0x294c66:0x82b8ba,
  0x333d49:0x8c9d96,0x3b686c:0x9ab5a6,0xf34232:0xe98578,0xffe7bc:0xfff3d9
};
var highBarrierTop=5.6,highBarrierGap=1.5,lowBarrierHeight=.85;
var materials={};function mat(c){if(!materials[c])materials[c]=new THREE.MeshLambertMaterial({color:new THREE.Color(casualColors[c]===undefined?c:casualColors[c]).convertSRGBToLinear()});return materials[c];}
var boxGeo=new THREE.BoxBufferGeometry(1,1,1),longBoxGeo=new THREE.BoxBufferGeometry(1,1,1,1,1,6);
function box(w,h,d,c,x,y,z,parent){var m=new THREE.Mesh(d>=10?longBoxGeo:boxGeo,mat(c));m.scale.set(w,h,d);m.position.set(x,y,z);(parent||scene).add(m);return m;}
// Three distinct railway beds, sleepers, platforms and city retaining walls.
var ground=box(250,.2,250,0x647782,0,-.45,-65);ground.geometry=new THREE.BoxBufferGeometry(1,1,1,1,1,100);
for(var t=0;t<10;t++){
 var group=new THREE.Group();group.position.z=-t*14;
 box(8.4,.28,14,0x677985,0,-.18,0,group);
 for(var l=0;l<3;l++){
  box(2.18,.04,14,0x425968,laneX[l],-.015,0,group);
  for(var tie=0;tie<10;tie++)box(1.95,.09,.24,0x886953,laneX[l],.015,-6.4+tie*1.4,group);
  box(.12,.13,14,0xa4c9d6,laneX[l]-.65,.09,0,group);box(.12,.13,14,0xa4c9d6,laneX[l]+.65,.09,0,group);
 }
 for(var side=-1;side<=1;side+=2){
  box(2.4,.65,14,0x8faaa9,side*5.4,.15,0,group);
  box(.17,.07,14,0xffb923,side*4.32,.51,0,group);
  // Low retaining wall opens the shop fronts; posts preserve street rhythm.
  box(.35,1.05,14,0xb96e56,side*6.45,.525,0,group);
  box(.48,.16,14,0xe1b087,side*6.45,1.05,0,group);
  for(var seam=0;seam<2;seam++)box(.37,.035,14,0x955547,side*6.45,.3+seam*.46,0,group);
  for(var post=0;post<3;post++)box(.52,1.45,.5,0xb96e56,side*6.45,.725,-6.7+post*6.7,group);
 }
 scene.add(group);track.push(group);
}
var buildingColors=[0xe5bd89,0x81b5c0,0xc4a1a0,0xd99677];
var canopyGeo=new THREE.SphereBufferGeometry(1,8,6);
for(var i=0;i<12;i++){
 var g=new THREE.Group(),side=i%2===0?-1:1,h=7+(i%4)*2;g.position.set(side*(8.8+(Math.floor(i/2)%3===2?1.3:0)),0,-Math.floor(i/2)*24-(side===1?5:0));
 box(4.7,h,10,buildingColors[i%4],0,h/2,0,g);box(4.95,.28,10.2,0x52677b,0,h,0,g);
 // Cornices and window recesses provide depth with the same baked draw call.
 for(var band=0;band<3;band++)box(.16,.14,10.1,0xe8d8b9,-side*2.39,2.65+band*2.3,0,g);
 box(.22,h,.25,0xe8d8b9,-side*2.4,h/2,-4.8,g);
 box(.22,h,.25,0xe8d8b9,-side*2.4,h/2,4.8,g);
 for(var f=0;f<3;f++)for(var w=0;w<3;w++){
  var wy=3.6+f*2.3,wz=-3+w*3;
  box(.10,1.48,1.62,0x43576a,-side*2.39,wy,wz,g);
  box(.13,1.18,1.30,0x4d839c,-side*2.46,wy,wz,g);
  box(.16,.09,1.42,0xdde1d7,-side*2.54,wy,wz,g);
  box(.16,1.28,.075,0xdde1d7,-side*2.54,wy,wz,g);
  box(.32,.16,1.8,0xe9d9bd,-side*2.52,wy-.76,wz,g);
  box(.20,.10,1.78,0xe9d9bd,-side*2.47,wy+.76,wz,g);
 }
 // Street details share the building's baked mesh and draw call.
 var streetX=-side*3.5;
 box(.18,4.8,.18,0x972a30,streetX,2.4,1,g);
 box(1.0,.15,.22,0xb52f31,streetX-side*.4,4.65,1,g);
 box(.55,.8,.55,0xff9b20,streetX-side*.75,4.15,1,g);
 box(.6,.1,.6,0xa83030,streetX-side*.75,4.6,1,g);
 box(.08,.23,.08,0xffc43d,streetX-side*.75,3.62,1,g);
 box(.65,.16,2.4,0xc92e35,streetX,.7,-2,g);
 box(.13,.6,2.4,0xa72432,streetX+side*.28,1.05,-2,g);
 for(var leg=-1;leg<=1;leg+=2)box(.14,.65,.14,0x682c38,streetX,.35,-2+leg*.85,g);
 box(.13,1.8,1.1,0x113c61,-side*2.5,5.5,3.7,g);
 for(var sign=0;sign<3;sign++)box(.15,.2,.65,0xffcf55,-side*2.59,5+sign*.45,3.7,g);
 // Rounded toy-like trees are baked into existing scenery meshes.
 var treeX=-side*3.6;
 box(.65,.4,.85,0xffefd6,treeX,.55,-4,g);
 box(.16,1.5,.16,0xbaaa87,treeX,1.4,-4,g);
 for(var leaf=0;leaf<3;leaf++){
  var canopy=new THREE.Mesh(canopyGeo,mat(i%3===0?0xefc0c2:0xa8d8b2));
  canopy.position.set(treeX+(leaf-1)*.28,2.25+(leaf===1?.5:0),-4);
  canopy.scale.set(.65,.83,.65);g.add(canopy);
 }
 // Fill the gaps with low shops. All pieces are direct children for bake().
 var shopZ=-9.4,shopH=4.4+(i%3)*.55,front=-side*2.48;
 box(4.7,shopH,7.9,buildingColors[(i+1)%4],0,shopH/2,shopZ,g);
 box(5,.24,8.15,0xe8d8b9,0,shopH,shopZ,g);
 box(.14,2.25,6.3,0x43576a,front,1.9,shopZ,g);
 for(var pane=0;pane<3;pane++){
  var pz=shopZ+(pane-1)*2.05;
  box(.18,1.95,1.8,0x4d839c,front-side*.06,1.86,pz,g);
  box(.23,.12,1.86,0xffefd6,front-side*.1,2.08,pz,g);
 }
 // Alternating canvas bands are solid geometry, with no alpha or extra textures.
 var shopAccent=i%2?0xd99483:0x79afa2;
 for(var stripe=0;stripe<9;stripe++){
  var az=shopZ-3.2+stripe*.8,ac=stripe%2?0xffefd6:shopAccent;
  var awning=box(1.2,.14,.8,ac,front-side*.48,3.18,az,g);
  awning.rotation.z=side*.14;
  box(.14,.30,.8,ac,front-side*1.06,3.0,az,g);
 }
 box(.22,.62,3.4,shopAccent,front-side*.05,3.91,shopZ,g);
 for(var emblem=0;emblem<3;emblem++){
  var mark=box(.25,.26,.26,0xffefd6,front-side*.1,3.91,shopZ+(emblem-1)*.75,g);
  mark.rotation.x=Math.PI/4;
 }
 // Small planters and crates stay on the pavement outside the playable lanes.
 var pavementX=side*5.65-g.position.x;
 box(.75,.56,1.5,0xbaaa87,pavementX,.76,shopZ-2.45,g);
 box(.69,.32,1.38,0x88b795,pavementX,1.13,shopZ-2.45,g);
 for(var bloom=0;bloom<3;bloom++)box(.24,.16,.23,0xefc0c2,pavementX,1.34,shopZ-2.9+bloom*.44,g);
 box(.65,.5,.7,0xe5bd89,pavementX,.73,shopZ+2.6,g);
 box(.53,.38,.56,0xd99677,pavementX,.73+.43,shopZ+2.6,g);
 // Window boxes and a set-back roof volume add layers to the skyline.
 for(var planter=0;planter<2;planter++){
  box(.44,.26,1.5,0xd99677,-side*2.63,2.98,-3+planter*6,g);
  box(.4,.22,1.36,0x88b795,-side*2.65,3.21,-3+planter*6,g);
 }
 box(2.3,1.4,2.9,buildingColors[(i+2)%4],side*.5,h+.7,-1.2,g);
 box(2.5,.17,3.1,0xe8d8b9,side*.5,h+1.43,-1.2,g);
 scene.add(g);decor.push(g);
}
// High railway gantries clear roof jumps; wires stay above the running camera.
var gantryHeight=15;
for(var gantryIndex=0;gantryIndex<5;gantryIndex++){
 var gantry=new THREE.Group();
 for(var gs=-1;gs<=1;gs+=2){
  box(.22,gantryHeight,.24,0x86aaa0,gs*4.08,gantryHeight/2,0,gantry);
  box(.5,.3,.5,0xffefd6,gs*4.08,.15,0,gantry);
 }
 box(8.6,.22,.28,0x86aaa0,0,gantryHeight,0,gantry);
 for(var gw=0;gw<3;gw++){
  box(.035,.035,28.8,0xa4bdb5,laneX[gw],gantryHeight-.4,-14.4,gantry);
  box(.09,.5,.09,0xe4d7b8,laneX[gw],gantryHeight-.2,0,gantry);
 }
 gantry.position.z=-18-gantryIndex*28.8;scene.add(gantry);decor.push(gantry);
}
// One untextured sky dome: gradient, sun and halo share one draw call.
// Linear colors are converted by the renderer, just like the town materials.
var skyTime=0;
var skyPalettes=[
 [0x83bddf,0xdef0ea,0xfff9eb,0xffedb2],
 [0xa8bcdf,0xffdfc2,0xfff0df,0xffdc9b],
 [0xb4b1d9,0xf1dce9,0xfff3f0,0xffe7c5]
].map(function(p){return p.map(function(c){return new THREE.Color(c).convertSRGBToLinear();});});
var skyUniforms={skyTop:{value:skyPalettes[0][0].clone()},skyHorizon:{value:skyPalettes[0][1].clone()},sunColor:{value:skyPalettes[0][3].clone()},sunDirection:{value:new THREE.Vector3(.075,.13,-1).normalize()}};
var skyMaterial=new THREE.ShaderMaterial({
 uniforms:skyUniforms,side:THREE.BackSide,depthWrite:false,depthTest:false,fog:false,
 vertexShader:'varying vec3 skyDirection;void main(){skyDirection=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.0);gl_Position=p.xyww;}',
 fragmentShader:[
  'uniform vec3 skyTop,skyHorizon,sunColor,sunDirection;varying vec3 skyDirection;',
  'void main(){vec3 d=normalize(skyDirection);float height=smoothstep(-.10,.40,d.y);',
  'vec3 color=mix(skyHorizon,skyTop,height);float sunlight=dot(d,sunDirection);',
  'color=mix(color,sunColor,.20*smoothstep(.987,1.0,sunlight));',
  'color=mix(color,sunColor,smoothstep(.9989,.9992,sunlight));',
  'gl_FragColor=vec4(color,1.0);',
  '#include <encodings_fragment>',
  '}'
 ].join('\n')
});
var skyDome=new THREE.Mesh(new THREE.SphereBufferGeometry(100,24,12),skyMaterial);
skyDome.name='pastel-sky';skyDome.frustumCulled=false;skyDome.renderOrder=-1000;scene.add(skyDome);
var cloudMaterial=new THREE.MeshBasicMaterial({color:skyPalettes[0][2],fog:false});
var clouds=new THREE.Group();
for(var a=0;a<7;a++){
 var cloud=new THREE.Group();cloud.position.set([-13,17,-18,7,-8,21,0][a],[17,20,19,23,22,28,25][a],-62-a*12);
 cloud.userData.skyX=cloud.position.x;cloud.userData.skyY=cloud.position.y;
 for(var puff=0;puff<3;puff++){
  var cloudMesh=new THREE.Mesh(canopyGeo,cloudMaterial);
  cloudMesh.position.set((puff-1)*2.3,puff===1?.8:0,0);cloudMesh.scale.set(3,puff===1?1.6:1.1,1.5);cloud.add(cloudMesh);
 }
 clouds.add(cloud);
}
scene.add(clouds);
function updateSky(dt,view){
 // Preserve the phase across lobby, takeoff and retry; pause freezes the sky.
 if(state!=='paused'&&state!=='over'&&state!=='error')skyTime+=dt;
 var phase=(skyTime/60)%skyPalettes.length,index=Math.floor(phase),mix=phase-index;
 mix=mix*mix*(3-2*mix);var from=skyPalettes[index],to=skyPalettes[(index+1)%skyPalettes.length];
 skyUniforms.skyTop.value.copy(from[0]).lerp(to[0],mix);
 skyUniforms.skyHorizon.value.copy(from[1]).lerp(to[1],mix);
 skyUniforms.sunColor.value.copy(from[3]).lerp(to[3],mix);
 cloudMaterial.color.copy(from[2]).lerp(to[2],mix);
 scene.fog.color.copy(skyUniforms.skyHorizon.value);
 skyDome.position.copy(view.position);
 // Fixed pooled clouds drift gently; altitude follow keeps flight out of clouds.
 clouds.children.forEach(function(c,i){
  c.position.x=c.userData.skyX+Math.sin(skyTime*.045+i*1.7)*3;
  c.position.y=c.userData.skyY+Math.sin(skyTime*.035+i)*.3+Math.max(0,view.position.y-cameraBaseY)*.8;
 });
}
function renderWorld(view,dt){updateSky(dt,view);updateMapWeather(view);renderer.render(scene,view);}
var shadow=new THREE.Mesh(new THREE.CircleBufferGeometry(.68,16),new THREE.MeshBasicMaterial({color:0x294c49,transparent:true,opacity:.25,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.05;scene.add(shadow);
player=new THREE.Group();scene.add(player);
// Temporary pursuer uses an independently skinned copy of the runner.
var pursuer=new THREE.Group();scene.add(pursuer);pursuer.visible=false;
var pursuitMixer=null,pursuitRun=null,pursuitIdle=null,pursuitDanger=0,pursuitIntro=0,pursuitGap=12,pursuitCaught=false,stumbleTime=0,contactCooldown=0;
var pursuitRecovery=10,pathSamples=Array.from({length:240},function(){return {d:-100,x:0,y:0};}),pathCursor=0;
var impactTime=0,impactLength=.6,impactFatal=false,impactSide=1,hitFreeze=0,deathDelay=0,reviveOffered=false;
var reactionBones=[],reactionRoot=null,reactionRootStart=0,reactionKind='scrape',reactionQ=new THREE.Quaternion(),reactionEuler=new THREE.Euler();
// Additive glance preserves the current Run phase and never rotates the player's root.
var glanceBones=[],glanceNext=0,glanceElapsed=-1,glanceWeight=0;
var glanceSeed=Date.now()%2147483647||1;
var glanceQ=new THREE.Quaternion(),glanceAxis=new THREE.Vector3(0,1,0);
function nextGlanceDelay(){glanceSeed=glanceSeed*16807%2147483647;return 40+(glanceSeed-1)/2147483646*20;}
function setupGlance(model){
 glanceBones=[];
 [['spine',8],['chest',40],['neck',22],['head',55]].forEach(function(entry){var bone=model.getObjectByName(entry[0]);if(bone)glanceBones.push({bone:bone,angle:entry[1]*Math.PI/180,base:new THREE.Quaternion(),applied:false});});
}
function restoreGlance(){
 glanceBones.forEach(function(r){if(r.applied){r.bone.quaternion.copy(r.base);r.applied=false;}});
}
function updateGlance(dt){
 var allowed=actionName==='Run'&&!airborne&&!mountActive&&!jetMode&&impactTime<=0&&stumbleTime<=0;
 if(glanceElapsed<0&&time>=glanceNext&&allowed){glanceElapsed=0;glanceNext=time+nextGlanceDelay();}
 if(glanceElapsed<0){glanceWeight=0;return;}
 if(!allowed){glanceElapsed=-1;glanceWeight=0;return;}
 glanceElapsed+=dt;
 var rise=Math.min(1,glanceElapsed/.38),fall=Math.max(0,Math.min(1,(1.55-glanceElapsed)/.60));
 rise=rise*rise*(3-2*rise);fall=fall*fall*(3-2*fall);glanceWeight=Math.min(rise,fall);
 if(glanceElapsed>=1.55){glanceElapsed=-1;glanceWeight=0;return;}
 glanceBones.forEach(function(r){r.base.copy(r.bone.quaternion);glanceQ.setFromAxisAngle(glanceAxis,r.angle*glanceWeight);r.bone.quaternion.copy(r.base).multiply(glanceQ).normalize();r.applied=true;});
}
function setupReactions(model){
 if(model.userData.characterLogic==='vehicle'){reactionRoot=null;return;}
 ['pelvis','spine','chest','neck','head','arm_L','arm_R','elbow_L','elbow_R','hip_L','hip_R','knee_L','knee_R','ankle_L','ankle_R'].forEach(function(name){
  var bone=model.getObjectByName(name);if(bone)reactionBones.push({name:name,bone:bone,base:new THREE.Quaternion()});
 });reactionRoot=model.getObjectByName('root');
}
function updateReaction(){
 if(!reactionBones.length||(!impactFatal&&impactTime<=0))return;
 var elapsed=impactLength-impactTime,phase=Math.min(1,elapsed/impactLength);
 var weight=impactFatal?Math.min(1,elapsed/.12):Math.sin(Math.PI*phase);
 var settle=Math.min(1,Math.max(0,(elapsed-.16)/.36));
 var pose;
 if(!impactFatal&&reactionKind==='mount'){
  pose={pelvis:[-10,0,0],spine:[-28,0,0],chest:[-12,0,0],neck:[18,0,0],head:[8,0,0],arm_L:[-35,0,45],arm_R:[-35,0,-45],elbow_L:[-65,0,0],elbow_R:[-65,0,0],hip_L:[-28,0,0],hip_R:[-28,0,0],knee_L:[55,0,0],knee_R:[55,0,0]};
 }else if(!impactFatal){
  var direction=impactSide<0?-1:1;
  pose={pelvis:[2,0,direction*6],spine:[-7,direction*8,direction*8],chest:[-4,0,0],neck:[8,-direction*10,0],head:[4,0,-direction*5],
   arm_L:[-18,0,direction<0?48:12],arm_R:[-18,0,direction<0?-12:-48],elbow_L:[direction<0?-45:-90,0,0],elbow_R:[direction<0?-90:-45,0,0],
   hip_L:[direction<0?-26:8,0,0],hip_R:[direction<0?8:-26,0,0],knee_L:[direction<0?42:24,0,0],knee_R:[direction<0?24:42,0,0]};
 }else if(reactionKind==='caught'){
  pose={pelvis:[0,0,0],spine:[-8,0,0],chest:[-5,0,0],neck:[8,20*settle,0],head:[6,15*settle,0],
   arm_L:[-20,0,42],arm_R:[-20,0,-42],elbow_L:[-85,0,0],elbow_R:[-85,0,0],hip_L:[-16,0,0],hip_R:[-16,0,0],knee_L:[35,0,0],knee_R:[35,0,0],ankle_L:[-16,0,0],ankle_R:[-16,0,0]};
 }else{
  pose={pelvis:[-3,0,0],spine:[-18+10*settle,0,0],chest:[-8+5*settle,0,0],neck:[12,0,0],head:[5+8*settle,0,0],
   arm_L:[-22+12*settle,0,24-8*settle],arm_R:[-22+12*settle,0,-24+8*settle],elbow_L:[-60+30*settle,0,0],elbow_R:[-60+30*settle,0,0],
   hip_L:[-20,0,0],hip_R:[-20,0,0],knee_L:[45,0,0],knee_R:[45,0,0],ankle_L:[-20,0,0],ankle_R:[-20,0,0]};
 }
 reactionBones.forEach(function(r){
  if(magnetTime>0&&(r.name==='arm_R'||r.name==='elbow_R'))return;
  if(impactFatal)r.bone.quaternion.copy(r.base);
  var angles=pose[r.name];if(!angles)return;
  reactionQ.setFromEuler(reactionEuler.set(angles[0]*Math.PI/180,angles[1]*Math.PI/180,angles[2]*Math.PI/180));
  r.bone.quaternion.slerp(reactionQ,weight);
 });
 if(impactFatal&&reactionRoot)reactionRoot.position.y=reactionRootStart-.045*weight*settle;
 player.updateMatrixWorld(true);
 if(magnetTime>0&&magnetHand){magnetHand.getWorldPosition(magnetTarget);magnetTarget.x+=.12;magnetTarget.y+=.12;magnetTarget.z+=.2;magnetHeld.position.copy(magnetTarget);}
 if(sneakerTime>0)updatePowerVisuals();
}
var runnerFront=.72,impactStartZ=0;
function showMountHUD(){
 var b=$('mount-button');if(!b)return;
 b.hidden=state!=='running'&&state!=='paused';
 var count=mountInventory.remaining(),used=mountInventory.usedThisRun();
 b.disabled=state!=='running'||!!jetMode||used||count<=0||mountActive||!mount||!mount.ready();
 b.setAttribute('data-used',used?'true':'false');
 var appearance=mountInventory.appearance(),icon=$('mount-button-icon'),src=mountInventory.icon();if(icon&&icon._mountAppearance!==appearance){icon.src=src;icon._mountAppearance=appearance;}
 b.setAttribute('aria-label','召唤'+(appearance==='polarbear'?'北极熊':'肥嘟嘟')+'，剩余坐骑券 '+count+' 张'+(used?'，本局已使用':''));
 var label='x'+count;if($('mount-count').textContent!==label)$('mount-count').textContent=label;
}
function summonMount(){
 if(state!=='running'||jetMode||mountActive||!mount||!mountInventory.available())return;
 if(!mount.ready()){mount.load();return;}
 if(!mountInventory.consume()){showMountHUD();return;}
 mountActive=true;$('toast').textContent='';showMountHUD();
}
function resetMount(){mountActive=mountSuspended=false;mountGrace=mountTap=0;queuedRoll=false;if(mount)mount.reset();showMountHUD();}
function mountProtect(){
 if(mountGrace>0)return true;
 if(!mountActive)return false;
 mountActive=false;queuedRoll=false;mountGrace=1.3;
 // Clear the immediate collision cluster so dismounting cannot cause another hit.
 obstaclePool.forEach(function(o){if(o.active&&Math.abs(o.mesh.position.z)<13){o.active=false;o.mesh.visible=false;}});
 if(mount){if(mount.dismount)mount.dismount();else mount.reset();}animate('Run');impact(false,0,'mount');impactLength=.72;impactTime=impactLength;hitFreeze=.11;$('toast').textContent='';showMountHUD();return true;
}
function stopAtContact(obstacle,front){
 if(mountProtect())return;
 // Rewind only the unused part of this frame to the contact plane.
 var step=obstacle.step||0,before=obstacle.mesh.position.z-step;
 var fraction=step>0?Math.max(0,Math.min(1,(front-before)/step)):1;
 var rewind=(1-fraction)*speed*lastStep;
 obstaclePool.forEach(function(o){if(o.active)o.mesh.position.z-=(o.step||0)*(1-fraction);});
 track.concat(decor).forEach(function(g){g.position.z-=rewind;});
 distance-=rewind;spawn+=rewind;
 // Test fixtures or lateral contacts may begin already inside the plane.
 if(obstacle.mesh.position.z>front)player.position.z=Math.max(player.position.z,obstacle.mesh.position.z-front);
 end();
}
var lastStep=0;
function impact(fatal,side,kind){
 sound.play('hit',fatal||kind==='mount');
 impactFatal=fatal;impactLength=fatal?.85:.6;impactTime=impactLength;impactSide=side||1;hitFreeze=fatal?.09:.045;
 reactionKind=kind||'crash';reactionBones.forEach(function(r){r.base.copy(r.bone.quaternion);});if(reactionRoot)reactionRootStart=reactionRoot.position.y;
 if(fatal)impactStartZ=player.position.z;
 $('impact-feedback').style.opacity=fatal?.55:.32;
}
function updateImpact(dt){
 if(state==='paused'||state==='error'||state==='reviving')return;
 impactTime=Math.max(0,impactTime-dt);var strength=impactTime/impactLength;
 $('impact-feedback').style.opacity=strength*(impactFatal?.55:reactionKind==='mount'?.42:.32);
 player.rotation.x=impactFatal?.06*(1-Math.exp(-12*(impactLength-impactTime))):reactionKind==='mount'&&impactTime>0?-.18*Math.sin(Math.PI*(1-strength)):0;
 if(impactFatal)player.position.z=impactStartZ+.24*(1-Math.exp(-14*(impactLength-impactTime)));
 player.rotation.z=0;
 updateReaction();
 if(!impactFatal&&impactTime===0)player.rotation.x=0;
 if(deathDelay>0){deathDelay=Math.max(0,deathDelay-dt);if(deathDelay===0&&state==='over')deathDecision();}
}
function applyBlackPursuer(copy){
 var enemyMaterials=new Map();
 function blackMaterial(original){
  if(enemyMaterials.has(original))return enemyMaterials.get(original);
  var material=original.clone();material.name='pursuer-black';material.userData.pursuerPrivate=true;
  material.onBeforeCompile=function(shader){
   // Rest-space coordinates keep the clean belly attached to the skinned torso.
   shader.vertexShader='varying vec3 vPursuerRestPosition;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPursuerRestPosition = position;');
   shader.fragmentShader='varying vec3 vPursuerRestPosition;\n'+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    float yellowMask = smoothstep(0.03, 0.12, diffuseColor.r - diffuseColor.b)
                     * smoothstep(0.02, 0.10, diffuseColor.g - diffuseColor.b)
                     * (1.0 - smoothstep(0.25, 0.55, diffuseColor.b / max(max(diffuseColor.r, diffuseColor.g), 0.001)));
    float inkShade = 0.009 + dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)) * 0.038;
    float torsoMask = smoothstep(-0.25, -0.22, vPursuerRestPosition.y) * (1.0 - smoothstep(0.26, 0.29, vPursuerRestPosition.y));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(inkShade), max(yellowMask, torsoMask));
    float bellyRadius = length(vec2(vPursuerRestPosition.x / 0.225, (vPursuerRestPosition.y - 0.045) / 0.15));
    float bellyMask = (1.0 - smoothstep(0.98, 1.02, bellyRadius)) * smoothstep(0.075, 0.095, vPursuerRestPosition.z);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.98), bellyMask);
   `);
  };
  material.customProgramCacheKey=function(){return 'pursuer-black-white-belly-v3';};
  enemyMaterials.set(original,material);return material;
 }
 copy.traverse(function(o){if(o.isMesh)o.material=Array.isArray(o.material)?o.material.map(blackMaterial):blackMaterial(o.material);});
}
function makePursuer(model,animations,id){
 if(pursuitMixer){pursuitMixer.stopAllAction();pursuitMixer.uncacheRoot(pursuer.children[0]);}pursuitRun=pursuitIdle=null;while(pursuer.children.length){var previous=pursuer.children[0];previous.traverse(function(o){if(o.isMesh){var list=Array.isArray(o.material)?o.material:[o.material];list.forEach(function(m){if(m.userData.pursuerPrivate)m.dispose();});}});releaseCharacter(previous);}
 var copy=cloneCharacter(model);if(id==='blacksea')applyBlackPursuer(copy);
 pursuer.add(copy);pursuer.scale.setScalar(.82);pursuer.userData.pursuerId=id||'blacksea';pursuer.userData.bodyType=id==='bigdog'?'quadruped':'small';
 pursuitMixer=new THREE.AnimationMixer(copy);
 animations.forEach(function(c){if(c.name==='Run')pursuitRun=pursuitMixer.clipAction(c);if(c.name==='Idle')pursuitIdle=pursuitMixer.clipAction(c);});
 if(id==='doubao'&&pursuitIdle){pursuitIdle.play();pursuitMixer.update(0);}
 pursuer.userData.restBones=[];copy.traverse(function(b){if(b.isBone)pursuer.userData.restBones.push({name:b.name,q:b.quaternion.clone(),p:b.position.clone()});});
 if(pursuitIdle)pursuitIdle.stop();if(pursuitRun)pursuitRun.play();
}
function resetPursuit(){
 pursuitDanger=0;pursuitIntro=2;pursuitGap=3.2;pursuitCaught=false;stumbleTime=contactCooldown=0;pathCursor=0;
 pathSamples.forEach(function(s,i){s.d=-30+i*.125;s.x=0;s.y=0;});
 player.rotation.z=0;pursuer.position.set(0,0,pursuitGap);pursuer.visible=true;
 impactTime=hitFreeze=deathDelay=0;impactFatal=false;player.rotation.x=0;$('impact-feedback').style.opacity=0;
 if(currentAction)currentAction.paused=false;
 if(reactionRoot)reactionRoot.position.y=jumpBase;
 if(pursuitIdle)pursuitIdle.stop();if(pursuitRun)pursuitRun.reset().play();
}
function stumble(o,previousX){
 if(mountProtect())return;
 // Push back out of the obstacle before resuming physics; repeated contact frames
 // are not independent mistakes. A new attempt after recovery can count again.
 lane=previousX<o.mesh.position.x?Math.max(0,o.lane-1):Math.min(2,o.lane+1);player.position.x=previousX;
 if(contactCooldown>0)return;
 if(pursuitDanger>0){end('caught');return;}
 pursuitDanger=pursuitRecovery;stumbleTime=.4;contactCooldown=.6;impact(false,previousX-o.mesh.position.x);
}
function updatePursuit(dt){
 if(!pursuitMixer)return;
 if(pursuer.userData.pursuerId==='bigdog'&&pursuitRun)pursuitRun.setEffectiveTimeScale(Math.max(.9,Math.min(1.45,Math.sqrt(speed/15))));
 pursuitMixer.update(dt);
 if(pursuitCaught){
  var catchBlend=1-Math.exp(-9*dt);pursuer.visible=true;
  pursuer.position.x+=(player.position.x-pursuer.position.x)*catchBlend;
  pursuer.position.y+=(py-pursuer.position.y)*catchBlend;
  var catchZ=player.position.z+2.15;pursuer.position.z+=(catchZ-pursuer.position.z)*catchBlend;
  if(Math.abs(pursuer.position.z-catchZ)<.12&&pursuitIdle){pursuitRun.stop();pursuitIdle.play();}return;
 }
 pursuitDanger=Math.max(0,pursuitDanger-dt);pursuitIntro=Math.max(0,pursuitIntro-dt);contactCooldown=Math.max(0,contactCooldown-dt);stumbleTime=Math.max(0,stumbleTime-dt);
 var sample=pathSamples[pathCursor];sample.d=distance;sample.x=player.position.x;sample.y=jetMode?0:py;pathCursor=(pathCursor+1)%pathSamples.length;
 var target=pursuitDanger>0?2.8:pursuitIntro>0?Math.max(3.2,pursuitGap):12;
 pursuitGap+=(target-pursuitGap)*(1-Math.exp(-4*dt));
 var wanted=distance-pursuitGap,closest=pathSamples[0],error=Infinity;
 for(var i=0;i<pathSamples.length;i++){var diff=Math.abs(pathSamples[i].d-wanted);if(diff<error){error=diff;closest=pathSamples[i];}}
 pursuer.position.x+=(closest.x-pursuer.position.x)*(1-Math.exp(-12*dt));
 pursuer.position.y+=(closest.y-pursuer.position.y)*(1-Math.exp(-12*dt));pursuer.position.z=pursuitGap;
 pursuer.visible=!jetMode&&pursuitGap<10;
}
// Shared faceted gold coin, with a raised rim and an original diamond relief.
function makeCoinGeometry(){
 var positions=[],colors=[];
 function triangle(a,b,c,color){
  var tint=new THREE.Color(color).convertSRGBToLinear();
  [a,b,c].forEach(function(v){positions.push(v[0],v[1],v[2]);colors.push(tint.r,tint.g,tint.b);});
 }
 function ring(r1,z1,r2,z2,side,color){
  for(var k=0;k<12;k++){
   var a=k*Math.PI/6,b=(k+1)*Math.PI/6;
   var p=[r1*Math.cos(a),r1*Math.sin(a),side*z1],q=[r2*Math.cos(a),r2*Math.sin(a),side*z2];
   var u=[r2*Math.cos(b),r2*Math.sin(b),side*z2],v=[r1*Math.cos(b),r1*Math.sin(b),side*z1];
   if(side>0){triangle(p,q,u,color);triangle(p,u,v,color);}
   else{triangle(p,u,q,color);triangle(p,v,u,color);}
  }
 }
 // Warm orange thickness stays visible when the coin rotates edge-on.
 ring(.25,.043,.25,-.043,1,0xdc8a08);
 for(var side=-1;side<=1;side+=2){
  for(var k=0;k<12;k++){
   var a=k*Math.PI/6,b=(k+1)*Math.PI/6;
   var p=[.194*Math.cos(a),.194*Math.sin(a),side*.043],q=[.194*Math.cos(b),.194*Math.sin(b),side*.043];
   triangle([0,0,side*.043],side>0?p:q,side>0?q:p,0xffbc0a);
  }
  ring(.194,.043,.208,.067,side,0xe39908);
  ring(.208,.067,.233,.067,side,0xffe365);
  ring(.233,.067,.25,.043,side,0xffca21);
  // Four sloping facets form a raised diamond instead of the reference emblem.
  var outline=[[0,.145],[.098,0],[0,-.145],[-.098,0]],facet=[0xffe77a,0xffcb24,0xe49a09,0xffd641];
  for(var j=0;j<4;j++){
   var v=outline[j],w=outline[(j+1)%4],p=[v[0],v[1],side*.049],q=[w[0],w[1],side*.049];
   triangle([0,0,side*.085],side>0?q:p,side>0?p:q,facet[j]);
  }
 }
 var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();g.computeBoundingSphere();return g;
}
// A shared low-poly birthday cake uses the same pickup pool and collision centers.
function makeCakeGeometry(){
 var positions=[],normals=[],colors=[];
 function part(geometry,color,x,y,z){
  geometry.translate(x||0,y||0,z||0);var g=geometry.index?geometry.toNonIndexed():geometry.clone(),p=g.attributes.position.array,n=g.attributes.normal.array,tint=new THREE.Color(color).convertSRGBToLinear();
  for(var j=0;j<p.length;j++){positions.push(p[j]);normals.push(n[j]);}for(var j=0;j<p.length/3;j++)colors.push(tint.r,tint.g,tint.b);g.dispose();geometry.dispose();
 }
 // Sponge, strawberry cream filling and a rounded ivory icing cap.
 part(new THREE.CylinderGeometry(.225,.225,.24,10),0xf1be73,0,-.055,0);
 part(new THREE.CylinderGeometry(.228,.228,.046,10),0xed9cae,0,-.04,0);
 part(new THREE.CylinderGeometry(.242,.238,.065,10),0xfff2dc,0,.085,0);
 for(var j=0;j<8;j++){var a=j*Math.PI/4;var drip=new THREE.SphereGeometry(.035,4,3);drip.scale(1,.85,1);part(drip,0xfff2dc,Math.cos(a)*.214,.055,Math.sin(a)*.214);}
 // Three berries leave the center free for a tiny birthday candle.
 for(var j=0;j<3;j++){var a=j*Math.PI*2/3+.5;part(new THREE.SphereGeometry(.034,5,3),0xe9788c,Math.cos(a)*.135,.13,Math.sin(a)*.135);}
 part(new THREE.CylinderGeometry(.018,.018,.115,6),0x88c8d6,0,.17,0);
 part(new THREE.ConeGeometry(.026,.066,6),0xffbc56,0,.26,0);
 var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeBoundingSphere();return g;
}
var cakeGeo=null,cakeMaterial=null,zhaoCoinGeo=null,zhaoCoinMaterial=null,zhaoCoinPending=null;
function loadZhaoCoin(){
 if(zhaoCoinGeo)return Promise.resolve();if(zhaoCoinPending)return zhaoCoinPending;
 zhaoCoinPending=new Promise(function(resolve,reject){new THREE.GLTFLoader().load('assets/zhao-coin.glb',function(g){try{
  var mesh=g.scene.getObjectByProperty('isMesh',true);if(!mesh||mesh.isSkinnedMesh)throw Error('金币模型无效');
  var geometry=mesh.geometry.clone();geometry.computeBoundingBox();var bounds=geometry.boundingBox,center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());geometry.translate(-center.x,-center.y,-center.z);geometry.scale(.55/size.y,.55/size.y,.55/size.y);geometry.computeBoundingSphere();
  var source=mesh.material;zhaoCoinMaterial=new THREE.MeshPhongMaterial({map:source.map,color:source.color.clone(),specular:0xffdd83,shininess:24});zhaoCoinGeo=geometry;source.dispose();mesh.geometry.dispose();resolve();
 }catch(e){zhaoCoinPending=null;reject(e);}},undefined,function(e){zhaoCoinPending=null;reject(e);});});return zhaoCoinPending;
}
function setPickupAppearance(id){
 var birthday=id==='birthday',zhao=id==='zhao'&&!!zhaoCoinGeo;if(birthday&&!cakeGeo){cakeGeo=makeCakeGeometry();cakeMaterial=new THREE.MeshPhongMaterial({vertexColors:true,specular:0xfff4e7,shininess:14});}
 coinPool.forEach(function(c){c.mesh.geometry=zhao?zhaoCoinGeo:birthday?cakeGeo:coinGeo;c.mesh.material=zhao?zhaoCoinMaterial:birthday?cakeMaterial:coinMaterial;c.mesh.userData.pickupAppearance=zhao?'zhao-coin':birthday?'cake':'coin';});
}
var coinGeo=makeCoinGeometry();
var coinMaterial=new THREE.MeshPhongMaterial({vertexColors:true,specular:0xffdd83,shininess:38,emissive:0x6a3200,emissiveIntensity:.16});
for(i=0;i<150;i++){var c=new THREE.Mesh(coinGeo,coinMaterial);c.visible=false;scene.add(c);coinPool.push({mesh:c,active:false});}
function makeObstacle(type){var gr=new THREE.Group();
 if(type==='train'||type==='rampTrain'||type==='movingTrain'){
  box(2.05,2.8,8,0xc4dce0,0,1.62,0,gr);box(2.1,.7,8.02,0x247b9e,0,.9,0,gr);
  box(1.78,.83,.08,0x213e55,0,2.12,4.05,gr);box(.055,.84,.1,0x53a9bb,0,2.12,4.1,gr);
  box(2.08,.2,8.05,0xf3c43e,0,1.27,0,gr);box(1.85,.25,7.8,0x3b6f88,0,3.12,0,gr);
  box(1.7,.24,.23,0x374351,0,.33,4.07,gr);
  if(type==='rampTrain'){
   var slope=Math.atan2(roofHeight,rampLength),length=Math.sqrt(rampLength*rampLength+roofHeight*roofHeight);
   var ramp=box(1.92,.12,length,0xd64b35,0,roofHeight/2-.05,7.5,gr);ramp.rotation.x=slope;
   for(var edge=-1;edge<=1;edge+=2){var stripe=box(.1,.13,length,0xf6cf64,edge*.84,roofHeight/2,7.5,gr);stripe.rotation.x=slope;}
  }
  for(var side=-1;side<=1;side+=2){
   box(.3,.22,.08,0xffe4a0,side*.67,1.02,4.12,gr);
   for(var win=0;win<4;win++)box(.035,.8,1.25,0x294c66,side*1.045,2.1,-2.8+win*1.85,gr);
   for(var wh=0;wh<2;wh++)box(.16,.4,1.2,0x333d49,side*.9,.21,-2.6+wh*5.2,gr);
  }
 }
 else if(type==='highBar'){
  // Same solid height and roll clearance; split the silhouette into a square
  // warning panel and a quieter reinforced lower apron instead of a striped wall.
  var panelBottom=3.0,panelTop=highBarrierTop-.32;
  box(2.1,highBarrierTop-highBarrierGap,.45,0x527d78,0,(highBarrierTop+highBarrierGap)/2,0,gr);
  for(var edge=-1;edge<=1;edge+=2){
   box(.16,highBarrierTop,.3,0x365e5b,edge*.97,highBarrierTop/2,0,gr);
   box(.28,.18,.42,0x365e5b,edge*.97,.09,0,gr);
  }
  // Coral sign and cream trim remain inside the original collision envelope.
  box(1.87,panelTop-panelBottom,.035,0xe87354,0,(panelTop+panelBottom)/2,.243,gr);
  for(var edge=-1;edge<=1;edge+=2)box(.085,panelTop-panelBottom,.055,0xffedc3,edge*.9,(panelTop+panelBottom)/2,.27,gr);
  box(1.88,.10,.055,0xffedc3,0,panelBottom+.05,.27,gr);
  box(2.1,.24,.49,0x365e5b,0,highBarrierTop-.12,0,gr);
  // Two broad downward chevrons, separated from the backing to avoid z-fighting.
  for(var stripe=0;stripe<2;stripe++)for(var half=-1;half<=1;half+=2){
   var chevron=box(1.04,.25,.055,0xffedc3,half*.445,4.64-stripe*.83,.29,gr);chevron.rotation.z=half*.48;
  }
  // Low-poly round reflectors sit within the top edge, without increasing height.
  for(var side=-1;side<=1;side+=2){
   var socketGeo=new THREE.CylinderBufferGeometry(.18,.18,.075,8);socketGeo.rotateX(Math.PI/2);
   var socket=new THREE.Mesh(socketGeo,mat(0x304f4d));socket.position.set(side*.7,highBarrierTop-.2,.285);gr.add(socket);
   var lampGeo=new THREE.CylinderBufferGeometry(.12,.12,.035,8);lampGeo.rotateX(Math.PI/2);
   var lamp=new THREE.Mesh(lampGeo,mat(0xffc34d));lamp.position.set(side*.7,highBarrierTop-.2,.34);gr.add(lamp);
  }
  // Solid lower apron makes the full standing/jumping collision area visible.
  box(1.7,panelBottom-highBarrierGap-.2,.035,0x789b8f,0,(panelBottom+highBarrierGap)/2,.243,gr);
  box(2.1,.16,.49,0xffedc3,0,highBarrierGap+.08,0,gr);
  box(.14,.48,.05,0xffedc3,0,2.32,.29,gr);
  for(var side=-1;side<=1;side+=2){var arrow=box(.14,.36,.05,0xffedc3,side*.11,2.08,.29,gr);arrow.rotation.z=-side*.7;}
 }
 else if(type==='bar'){box(.17,2.6,.25,0x3b686c,-.95,1.3,0,gr);box(.17,2.6,.25,0x3b686c,.95,1.3,0,gr);box(2.05,.75,.45,0xf34232,0,2.15,0,gr);for(var j=-1;j<=1;j++)box(.25,.76,.47,0xffe7bc,j*.62,2.15,0,gr);}
 else{
  // Adjacent solid color sections, not overlapping stripe boxes.
  // The previous overlays had coplanar top faces and flickered in motion.
  var sections=[.235,.24,.38,.24,.38,.24,.235],edge=-.975;
  for(var k=0;k<sections.length;k++){var width=sections[k];box(width,lowBarrierHeight,.5,k%2?0xffe7bc:0xf34232,edge+width/2,lowBarrierHeight/2,0,gr);edge+=width;}
 }
 // Match the full car silhouette to its collision roof; ramps already use roofHeight.
 if(type==='train'||type==='rampTrain'||type==='movingTrain'){var heightScale=roofHeight/3.245;gr.children.forEach(function(m){if(m.rotation.x===0){m.position.y*=heightScale;m.scale.y*=heightScale;}});}
 if(type==='movingTrain'){
  box(2.12,.35,8.08,0xeaa45d,0,1.75,0,gr);
  box(.46,.25,.12,0xfff6b3,-.65,1.4,4.18,gr);box(.46,.25,.12,0xfff6b3,.65,1.4,4.18,gr);
 }
 if(type==='train'||type==='rampTrain'||type==='movingTrain')gr.children.forEach(function(m){if(m.rotation.x===0){m.position.z*=trainLengthScale;m.scale.z*=trainLengthScale;}else m.position.z+=trainHalfLength-4;});
 scene.add(gr);gr.visible=false;return{mesh:gr,type:type,active:false};}
// Rebalance the same 68 pooled obstacles for denser gates; no runtime allocations.
for(i=0;i<28;i++)obstaclePool.push(makeObstacle('train'));
for(i=0;i<8;i++){obstaclePool.push(makeObstacle('bar'));obstaclePool.push(makeObstacle('hurdle'));obstaclePool.push(makeObstacle('rampTrain'));}
for(i=0;i<10;i++)obstaclePool.push(makeObstacle('highBar'));
for(i=0;i<6;i++)obstaclePool.push(makeObstacle('movingTrain'));
// Bake each reusable scenery/obstacle group into one vertex-colored draw call.
var bakedMaterial=new THREE.MeshLambertMaterial({vertexColors:true});
function bake(gr){var positions=[],normals=[],colors=[];gr.children.slice().forEach(function(m){if(!m.isMesh)return;m.updateMatrix();var geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();geo.applyMatrix4(m.matrix);var p=geo.attributes.position.array,n=geo.attributes.normal.array,c=m.material.color;for(var k=0;k<p.length;k++){positions.push(p[k]);normals.push(n[k]);}for(k=0;k<p.length/3;k++)colors.push(c.r,c.g,c.b);geo.dispose();gr.remove(m);});var geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.computeBoundingSphere();gr.add(new THREE.Mesh(geometry,bakedMaterial));}
track.concat(decor).forEach(bake);obstaclePool.forEach(function(o){bake(o.mesh);});
clouds.children.forEach(function(cloud){bake(cloud);cloud.children[0].material=cloudMaterial;});
// Each themed tile has a distinct baked silhouette; rail collision geometry stays shared.
var currentMapTheme=null,mapSnowCaps=[],mapWeatherArray=new Float32Array(200*3),mapWeatherGeo=new THREE.BufferGeometry();
mapWeatherGeo.setAttribute('position',new THREE.BufferAttribute(mapWeatherArray,3));
var mapWeatherMat=new THREE.PointsMaterial({color:0xffb7d1,size:.12,transparent:true,opacity:.8,depthWrite:false}),mapWeather=new THREE.Points(mapWeatherGeo,mapWeatherMat);mapWeather.name='map-weather';mapWeather.frustumCulled=false;mapWeather.visible=false;scene.add(mapWeather);
// One pooled draw call; softly rounded flakes need no texture or per-frame allocations.
mapWeatherMat.onBeforeCompile=function(shader){shader.fragmentShader=shader.fragmentShader.replace('#include <map_particle_fragment>', '#include <map_particle_fragment>\nfloat flakeRadius=length(gl_PointCoord-vec2(0.5));\nif(flakeRadius>0.5)discard;\ndiffuseColor.a*=1.0-smoothstep(0.28,0.5,flakeRadius);');};
var mapSceneryTiles=[];
if(window.RunnerMapScenery)for(var tileIndex=0;tileIndex<12;tileIndex++){
 var tile=decor[tileIndex],original=tile.children[0],variants=RunnerMapScenery(THREE,tileIndex,bake);
 Object.keys(variants).forEach(function(id){tile.add(variants[id]);});mapSceneryTiles.push({original:original,variants:variants});
}
function mapColorKey(r,g,b){return Math.round(r*10000)+','+Math.round(g*10000)+','+Math.round(b*10000);}
function applyMapTheme(theme){
 if(!theme)return;currentMapTheme=theme;
 var lut={};Object.keys(theme.colors).forEach(function(key){var a=new THREE.Color(Number(key)).convertSRGBToLinear(),b=new THREE.Color(theme.colors[key]).convertSRGBToLinear();lut[mapColorKey(a.r,a.g,a.b)]=b;});
 track.concat(decor).forEach(function(group){group.children.forEach(function(mesh){if(!mesh.isMesh||mesh.name.indexOf('map-scenery-')===0||!mesh.geometry.attributes.color)return;var attr=mesh.geometry.attributes.color,data=attr.array;
  if(!mesh.geometry.userData.mapOriginalColors)mesh.geometry.userData.mapOriginalColors=new Float32Array(data);
  var original=mesh.geometry.userData.mapOriginalColors;
  for(var i=0;i<data.length;i+=3){var c=lut[mapColorKey(original[i],original[i+1],original[i+2])];data[i]=c?c.r:original[i];data[i+1]=c?c.g:original[i+1];data[i+2]=c?c.b:original[i+2];}attr.needsUpdate=true;
 });});
 var groundColor=theme.colors[0xc6dec9]||0xc6dec9;ground.material.color.setHex(groundColor).convertSRGBToLinear();
 if(homeScene)homeScene.stage.traverse(function(mesh){if(!mesh.isMesh||mesh.isSkinnedMesh||!mesh.material.color||mesh.material.map)return;var m=mesh.material;if(!m.userData.mapOriginal)m.userData.mapOriginal=m.color.clone();var o=m.userData.mapOriginal,c=lut[mapColorKey(o.r,o.g,o.b)];m.color.copy(c||o);});
 skyPalettes=theme.sky.map(function(row){return row.map(function(hex){return new THREE.Color(hex).convertSRGBToLinear();});});
 mapSceneryTiles.forEach(function(tile){tile.original.visible=theme.id==='town';Object.keys(tile.variants).forEach(function(id){tile.variants[id].visible=id===theme.id;});});mapWeather.visible=theme.id==='snow'||theme.id==='sakura';mapWeatherMat.color.setHex(theme.id==='snow'?0xffffff:0xe895bc).convertSRGBToLinear();mapWeatherMat.size=theme.id==='snow'?.16:.13;mapWeatherMat.opacity=theme.id==='snow'?.95:.8;
 if($('map-button'))$('map-button').setAttribute('aria-label','切换地图，当前'+theme.name);
 $('message').textContent=theme.id==='town'?'穿过奶油色的小镇，收集一路小金币。':theme.note+'，出发跑酷吧。';
}
function updateMapWeather(view){
 if(!mapWeather.visible)return;var snow=currentMapTheme.id==='snow',count=snow?(quality<1||settings.mode()==='low'?96:200):48;
 mapWeatherGeo.setDrawRange(0,count);
 if(snow){
  // Fill the viewing volume, including the tracks, in both lobby and running cameras.
  mapWeather.position.copy(view.position);mapWeather.quaternion.copy(view.quaternion);
  for(var i=0;i<count;i++){var phase=(skyTime*(.085+(i%5)*.009)+i*.6180339)%1;
   mapWeatherArray[i*3]=((i*.7548777)%1-.5)*22+Math.sin(skyTime*.55+i)*.7;
   mapWeatherArray[i*3+1]=8-phase*16;
   mapWeatherArray[i*3+2]=-5-((i*.5698403)%1)*35;
  }
 }else{
  mapWeather.position.set(0,0,0);mapWeather.quaternion.set(0,0,0,1);
  for(var i=0;i<count;i++){var phase=(skyTime*.10+i*.618)%1;mapWeatherArray[i*3]=view.position.x+(i%2?1:-1)*(2+(i%7)*.8)+Math.sin(skyTime*.7+i)*.45;mapWeatherArray[i*3+1]=view.position.y+4-phase*10;mapWeatherArray[i*3+2]=view.position.z-5-(i%11)*3;}
 }
 mapWeatherGeo.attributes.position.needsUpdate=true;
}
function acquire(type,l,z){for(var j=0;j<obstaclePool.length;j++){var o=obstaclePool[j];if(!o.active&&o.type===type){o.active=true;o.step=0;o.travelSpeed=type==='rampTrain'?0:arguments[3]===undefined?(type==='movingTrain'?10:0):arguments[3];o.roofTraffic=!!arguments[4];o.mesh.visible=true;o.mesh.position.set(laneX[l],0,z);o.lane=l;return;}}}
function coin(l,z,y,travelSpeed){for(var j=0;j<coinPool.length;j++){var c=coinPool[j];if(!c.active){c.active=true;c.travelSpeed=travelSpeed||0;c.sky=y>8;c.pulling=false;c.pullTime=0;c.mesh.scale.setScalar(1);c.mesh.visible=true;c.mesh.position.set(laneX[l],y===undefined?.95:y,z);return;}}}
// Magnet uses pooled coins and a fixed particle pool; no allocations on pickup.
// Official base upgrade screenshot: 12s. Spawn tuning below is project-owned.
var magnetDuration=12,magnetTime=0,magnetNext=0,magnetPickupActive=false,magnetPulse=0;
function magnetGap(){return 120+Math.random()*144;}
function spawnCourseMagnet(z,safe,type){
 var courseDistance=distance-z;
 if(magnetPickupActive||powerPickupActive||courseDistance<magnetNext||!safe.length)return;
 var chosenLane=safe[Math.floor(Math.random()*safe.length)];
 if(!type||type==='magnet')placeMagnet(chosenLane,z);else placePower(type,chosenLane,z);
 magnetNext=courseDistance+magnetGap();
}
// Base durations from the official upgrade screen; movement tuning is local.
var sneakerDuration=12,sneakerTime=0,sneakerHeight=6.8;
var jetDuration=9,jetTime=0,jetMode='',jetHeight=24,jetTransition=0,jetFrom=0,skyCoinGap=0;
var skyCoinLane=1,skyCoinRows=0,skyCoinBranch=-1;
var powerPickupActive=false,powerPickupType='',powerPickupMesh=null;
var ankleL=null,ankleR=null,shoePosition=new THREE.Vector3(),shoeCorrection=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,Math.PI,0));
function makeShoe(){
 var shoe=new THREE.Group();
 box(.43,.1,.76,0xffdf79,0,-.08,-.08,shoe);
 var toe=new THREE.Mesh(canopyGeo,mat(0xec9352));toe.scale.set(.23,.14,.39);toe.position.set(0,.04,-.13);shoe.add(toe);
 box(.32,.25,.32,0x7ab55b,0,.2,.07,shoe);
 for(var lace=0;lace<3;lace++)box(.27,.035,.05,0xfff0b9,0,.19,-.07-lace*.08,shoe);
 bake(shoe);return shoe;
}
var shoeLeft=makeShoe(),shoeRight=makeShoe();shoeLeft.visible=shoeRight.visible=false;scene.add(shoeLeft);scene.add(shoeRight);
var sneakersPickup=new THREE.Group();
var shoeA=makeShoe(),shoeB=makeShoe();shoeA.position.x=-.26;shoeB.position.x=.26;sneakersPickup.add(shoeA);sneakersPickup.add(shoeB);sneakersPickup.scale.setScalar(1.35);sneakersPickup.visible=false;scene.add(sneakersPickup);
function makeJetpack(){
 var pack=new THREE.Group();
 box(.58,.65,.27,0xe4ab40,0,.13,0,pack);
 for(var s=-1;s<=1;s+=2){
  var tank=new THREE.Mesh(canopyGeo,mat(0x6bb652));tank.scale.set(.23,.52,.24);tank.position.set(s*.31,.18,.02);pack.add(tank);
  box(.4,.13,.43,0xffc854,s*.31,.5,.02,pack);
  box(.3,.16,.32,0xda7540,s*.31,-.3,.02,pack);
 }
 bake(pack);return pack;
}
var jetPickup=makeJetpack();jetPickup.visible=false;scene.add(jetPickup);
var jetWorn=makeJetpack();jetWorn.position.set(0,1.13,.46);jetWorn.visible=false;player.add(jetWorn);
var flameGeo=new THREE.ConeBufferGeometry(.16,.95,8),flameMaterial=new THREE.MeshBasicMaterial({color:0xffb638}),jetFlames=[];
for(var flameSide=-1;flameSide<=1;flameSide+=2){var flame=new THREE.Mesh(flameGeo,flameMaterial);flame.rotation.z=Math.PI;flame.position.set(flameSide*.31,-.8,.02);jetWorn.add(flame);jetFlames.push(flame);}
var trailColors=[0xffb955,0xff8fbb,0xa2e0ff,0xc3aeef],jetTrail=[];
for(var trail=0;trail<12;trail++){var trailMesh=new THREE.Mesh(canopyGeo,new THREE.MeshBasicMaterial({color:trailColors[trail%4],transparent:true,opacity:.65,depthWrite:false}));trailMesh.visible=false;scene.add(trailMesh);jetTrail.push(trailMesh);}
// Pooled flight streaks stay outside the character silhouette.
var jetStreakGeo=new THREE.BoxBufferGeometry(.045,.045,1),jetStreaks=[];
for(var si=0;si<18;si++){var streak=new THREE.Mesh(jetStreakGeo,new THREE.MeshBasicMaterial({color:si%3===0?0xffd270:0x69c6f3,transparent:true,opacity:0,depthWrite:false}));streak.visible=false;streak.name='jet-speed-streak';scene.add(streak);jetStreaks.push(streak);}
function jetSpeedMultiplier(){if(jetMode==='flying')return 1.5;if(jetMode==='landing'){var t=jetTransition;return 1+.5*(1-t*t*(3-2*t));}return 1;}
function showPowerHUD(){
 var values=[['sneakers',sneakerTime,sneakerDuration],['jetpack',jetTime,jetDuration]];
 for(var i=0;i<values.length;i++){var v=values[i];$(v[0]+'-status').hidden=v[1]<=0;$(v[0]+'-seconds').textContent=Math.ceil(v[1])+'s';$(v[0]+'-fill').style.transform='scaleX('+Math.max(0,v[1]/v[2])+')';}
}
function resetPowers(){
 sneakerTime=jetTime=jetTransition=skyCoinGap=0;mountSuspended=false;jetMode='';powerPickupActive=false;powerPickupType='';
 sneakersPickup.visible=jetPickup.visible=shoeLeft.visible=shoeRight.visible=jetWorn.visible=false;
 jetTrail.concat(jetStreaks).forEach(function(m){m.visible=false;});showPowerHUD();
}
function placePower(type,l,z){
 if(type!=='sneakers'&&type!=='jetpack')return;
 sneakersPickup.visible=jetPickup.visible=false;powerPickupType=type;powerPickupActive=true;
 powerPickupMesh=type==='sneakers'?sneakersPickup:jetPickup;
 powerPickupMesh.position.set(laneX[l],1.15,z);powerPickupMesh.visible=true;
}
function activatePower(type){
 if(type==='sneakers'){sneakerTime=sneakerDuration;}
 if(type==='jetpack'){
  // Keep the collision shield through flight, including a refreshed jetpack.
  if(!jetMode)mountSuspended=mountActive;
  mountActive=false;if(mount)mount.reset();
  jetTime=jetDuration;jetMode='flying';jetFrom=py;jetTransition=0;skyCoinGap=0;
  vy=0;airborne=true;roll=0;animate('Idle');
  coinPool.forEach(function(c){if(c.active&&c.sky){c.active=false;c.mesh.visible=false;}});
  skyCoinLane=lane;skyCoinRows=3;skyCoinBranch=-1;
  for(var z=-10;z>=-55;z-=5.4)spawnSkyCoins(z);
  skyCoinGap=5.4;
 }
 showPowerHUD();
}
// Short collectible runs, joined only to an adjacent lane. Reuse the coin pool.
function spawnSkyCoins(z){
 if(skyCoinRows<=0){
  var previous=skyCoinLane;
  skyCoinLane=previous===1?(Math.random()<.5?0:2):1;
  skyCoinRows=3+Math.floor(Math.random()*3);
  skyCoinBranch=Math.random()<.35?previous:-1;
 }
 coin(skyCoinLane,z,jetHeight+.95);
 if(skyCoinBranch!==-1)coin(skyCoinBranch,z,jetHeight+.95);
 skyCoinRows--;
}
// Recycle obstacles around the touchdown corridor; keep distant course rows.
function clearJetLandingObstacles(remaining){
 var horizon=remaining+.5;
 obstaclePool.forEach(function(o){
  if(!o.active)return;
  var train=o.type==='train'||o.type==='movingTrain'||o.type==='rampTrain';
  var front=o.type==='rampTrain'?-trainRampEnd-runnerFront:train?-trainFront-runnerFront:-.25-runnerFront;
  var rear=train?trainHalfLength:.5;
  var z=o.mesh.position.z,future=z+(speed+(o.travelSpeed||0))*horizon;
  if(z<rear+2&&future>front-2){o.active=false;o.mesh.visible=false;}
 });
}
function updatePowers(dt,dz){
 if(sneakerTime>0&&!jetMode)sneakerTime=Math.max(0,sneakerTime-dt);
 if(powerPickupActive){
  powerPickupMesh.position.z+=dz;powerPickupMesh.position.y=1.15+Math.sin(clock*4)*.12;powerPickupMesh.rotation.y=Math.sin(clock*2)*.4;
  if(!jetMode&&Math.abs(powerPickupMesh.position.z)<1.05&&Math.abs(powerPickupMesh.position.x-player.position.x)<.9&&Math.abs(powerPickupMesh.position.y-(py+1))<1){var type=powerPickupType;powerPickupActive=false;powerPickupMesh.visible=false;activatePower(type);}
  else if(powerPickupMesh.position.z>12){powerPickupActive=false;powerPickupMesh.visible=false;}
 }
 if(!jetMode)return false;
 vy=0;airborne=true;roll=0;
 if(jetMode==='flying'){
  jetTime=Math.max(0,jetTime-dt);jetTransition=Math.min(1,jetTransition+dt/.7);
  var t=jetTransition;py=jetFrom+(jetHeight-jetFrom)*t*t*(3-2*t);
  skyCoinGap-=dz;while(skyCoinGap<=0){spawnSkyCoins(-55-skyCoinGap);skyCoinGap+=5.4;}
  if(jetTime===0){clearJetLandingObstacles(.85);jetMode='landing';jetFrom=py;jetTransition=0;showPowerHUD();}
 }else{
  clearJetLandingObstacles((1-jetTransition)*.85);
  jetTransition=Math.min(1,jetTransition+dt/.85);var t=jetTransition;py=jetFrom*(1-t*t*(3-2*t));
  if(t===1){jetMode='';py=0;airborne=false;mountActive=mountSuspended;mountSuspended=false;animate('Run');coinPool.forEach(function(c){if(c.active&&c.sky){c.active=false;c.pulling=false;c.mesh.visible=false;}});}
 }
 return true;
}
function updatePowerVisuals(){
 player.updateMatrixWorld(true);
 var shoesVisible=sneakerTime>0&&(sneakerTime>3||Math.sin(clock*15)>-.35);
 shoeLeft.visible=shoeRight.visible=shoesVisible&&characterId!=='sedan'&&characterId!=='ice';
 if(ankleL&&ankleR){ankleL.getWorldPosition(shoePosition);shoeLeft.position.copy(shoePosition);ankleL.getWorldQuaternion(shoeLeft.quaternion);shoeLeft.quaternion.multiply(shoeCorrection);ankleR.getWorldPosition(shoePosition);shoeRight.position.copy(shoePosition);ankleR.getWorldQuaternion(shoeRight.quaternion);shoeRight.quaternion.multiply(shoeCorrection);}
 jetWorn.visible=!!jetMode;
 for(var i=0;i<jetFlames.length;i++)jetFlames[i].scale.y=1.25+Math.sin(clock*38+i)*.25;
 for(i=0;i<jetTrail.length;i++){
  var m=jetTrail[i];m.visible=!!jetMode;
  if(jetMode){var phase=((clock*1.8+i/jetTrail.length)%1);m.position.set(player.position.x+(i%2?-.32:.32)+Math.sin(i+clock)*phase*.1,py+.55-phase*.9,.55+phase*3);m.scale.set(.08+phase*.07,.10+phase*.08,.28+phase*.7);m.material.opacity=(1-phase)*.85;}
 }
 for(i=0;i<jetStreaks.length;i++){
  var streak=jetStreaks[i];streak.visible=!!jetMode;
  if(jetMode){var phase=(clock*1.7+i/jetStreaks.length)%1,side=i%2?1:-1,strength=jetMode==='landing'?1-jetTransition:1;
   streak.position.set(player.position.x+side*(1.9+(i%5)*.48),py-.4+(i%6)*.85,-18+phase*28);
   streak.scale.z=2.3+(i%4)*.65;streak.material.opacity=Math.pow(Math.sin(Math.PI*phase),.65)*.82*strength;
  }
 }

}
var magnetRed=new THREE.MeshLambertMaterial({color:0xe94345,emissive:0x651014,emissiveIntensity:.18});
var magnetTip=new THREE.MeshLambertMaterial({color:0xfff4d7});
var magnetArc=new THREE.TorusBufferGeometry(.36,.12,6,16,Math.PI);
function makeMagnet(){
 var g=new THREE.Group(),curve=new THREE.Mesh(magnetArc,magnetRed);curve.rotation.z=Math.PI;g.add(curve);
 for(var s=-1;s<=1;s+=2){
  var stem=new THREE.Mesh(boxGeo,magnetRed);stem.scale.set(.24,.36,.24);stem.position.set(s*.36,.18,0);g.add(stem);
  var tip=new THREE.Mesh(boxGeo,magnetTip);tip.scale.set(.25,.2,.25);tip.position.set(s*.36,.45,0);g.add(tip);
 }return g;
}
var magnetPickup=makeMagnet();magnetPickup.scale.setScalar(.9);magnetPickup.visible=false;scene.add(magnetPickup);
var magnetHeld=makeMagnet();magnetHeld.scale.setScalar(.42);magnetHeld.rotation.z=-.28;magnetHeld.visible=false;scene.add(magnetHeld);
var magnetHand=null,magnetArm=null,magnetElbow=null,magnetTarget=new THREE.Vector3();
var magnetGlowMaterial=new THREE.MeshBasicMaterial({color:0xffdd76,transparent:true,opacity:.55,depthWrite:false,side:THREE.DoubleSide});
var magnetGlow=new THREE.Mesh(new THREE.RingBufferGeometry(.7,.8,32),magnetGlowMaterial);magnetGlow.rotation.x=-Math.PI/2;magnetGlow.visible=false;scene.add(magnetGlow);
var sparkMaterial=new THREE.MeshBasicMaterial({color:0xffd76c,transparent:true,opacity:.9,depthWrite:false});
var sparkGeo=new THREE.OctahedronBufferGeometry(.055,0),magnetSparks=[];
for(var ms=0;ms<18;ms++){var spark=new THREE.Mesh(sparkGeo,sparkMaterial);spark.visible=false;scene.add(spark);magnetSparks.push({mesh:spark,life:0,phase:ms*2.4});}
function showMagnetHUD(){
 $('magnet-status').hidden=magnetTime<=0;
 $('magnet-seconds').textContent=Math.ceil(magnetTime)+'s';
 $('magnet-fill').style.transform='scaleX('+Math.max(0,magnetTime/magnetDuration)+')';
 $('magnet-status').setAttribute('data-ending',magnetTime>0&&magnetTime<3?'true':'false');
}
function placeMagnet(l,z,y){magnetPickupActive=true;magnetPickup.visible=true;magnetPickup.position.set(laneX[l],y===undefined?1.15:y,z);magnetPickup.userData.baseY=magnetPickup.position.y;}
function activateMagnet(){magnetTime=magnetDuration;magnetPulse=1;magnetHeld.visible=true;showMagnetHUD();}
function resetMagnet(){
 magnetTime=0;magnetNext=magnetGap();magnetPulse=0;magnetPickupActive=false;
 magnetPickup.visible=magnetHeld.visible=magnetGlow.visible=false;
 magnetSparks.forEach(function(s){s.life=0;s.mesh.visible=false;});showMagnetHUD();
}
// Small camera-facing streaks, not an oversized screen-space star. Six pooled
// bursts share one mesh (96 triangles) and depth-test against the character.
var coinFx=null,coinFxCursor=0,coinHudPulse=0;
function ensureCoinFeedback(){
 if(coinFx)return;
 var count=6,quads=count*8,pos=new Float32Array(quads*12),uv=new Float32Array(quads*8),fade=new Float32Array(quads*4),indices=[];
 for(var k=0;k<quads;k++){var v=k*4;uv.set([0,0,1,0,1,1,0,1],k*8);indices.push(v,v+1,v+2,v,v+2,v+3);}
 var geometry=new THREE.BufferGeometry();geometry.setIndex(indices);geometry.setAttribute('position',new THREE.BufferAttribute(pos,3));geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));geometry.setAttribute('fade',new THREE.BufferAttribute(fade,1));
 geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);geometry.attributes.fade.setUsage(THREE.DynamicDrawUsage);
 var material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,vertexShader:'attribute float fade;varying float vFade;varying vec2 vUv;void main(){vFade=fade;vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'varying float vFade;varying vec2 vUv;void main(){float u=vUv.x;float taper=.18+.82*sin(3.14159265*u);float edge=abs(vUv.y-.5)*2.0/taper;float shape=(1.0-smoothstep(.62,1.0,edge))*smoothstep(0.0,.14,u)*(1.0-smoothstep(.85,1.0,u));float core=1.0-smoothstep(.15,.66,edge);vec3 gold=mix(vec3(1.0,.58,.08),vec3(1.0,.96,.65),core);gl_FragColor=vec4(gold,shape*vFade);}' });
 var mesh=new THREE.Mesh(geometry,material);mesh.name='coin-pickup-streaks';mesh.frustumCulled=false;mesh.renderOrder=30;mesh.visible=false;scene.add(mesh);
 coinFx={pos:pos,fade:fade,life:new Float32Array(count),origin:new Float32Array(count*3),seed:new Float32Array(count),cooldown:0,angles:[.04,.62,-.54,Math.PI-.04,Math.PI-.62,Math.PI+.54,1.07,Math.PI-1.07],mesh:mesh,geometry:geometry,right:new THREE.Vector3(),up:new THREE.Vector3()};
}
function coinFeedback(position){
 ensureCoinFeedback();coinHudPulse=1;
 // A magnet may collect several coins in the same frame; keep that one clean pulse.
 if(coinFx.cooldown>0)return;
 var k=coinFxCursor++%6,j=k*3;coinFx.life[k]=.34;coinFx.seed[k]=(coinFxCursor%5-2)*.035;coinFx.cooldown=.07;
 coinFx.origin[j]=player.position.x;coinFx.origin[j+1]=player.position.y+(mountActive?1.65:1.15);coinFx.origin[j+2]=player.position.z-.30;
 coinFx.mesh.visible=true;
}
function resetCoinFeedback(){coinFxCursor=0;coinHudPulse=0;$('hud-coin-icon').style.transform='';if(coinFx){coinFx.life.fill(0);coinFx.fade.fill(0);coinFx.cooldown=0;coinFx.mesh.visible=false;}}
function updateCoinFeedback(dt){
 coinHudPulse=Math.max(0,coinHudPulse-dt/.24);$('hud-coin-icon').style.transform=coinHudPulse?'scale('+(1+.08*Math.sin(coinHudPulse*Math.PI))+')':'';
 if(!coinFx)return;coinFx.cooldown=Math.max(0,coinFx.cooldown-dt);
 camera.updateMatrixWorld(true);coinFx.right.setFromMatrixColumn(camera.matrixWorld,0);coinFx.up.setFromMatrixColumn(camera.matrixWorld,1);
 var right=coinFx.right,up=coinFx.up,alive=false,angles=coinFx.angles;
 for(var k=0;k<6;k++){
  coinFx.life[k]=Math.max(0,coinFx.life[k]-dt);var t=1-coinFx.life[k]/.34,ease=1-Math.pow(1-t,3),j=k*3;
  var opacity=Math.min(1,t/.09)*Math.min(1,(1-t)/.62);alive=alive||coinFx.life[k]>0;
  for(var n=0;n<8;n++){
   var chip=n>=6,angle=angles[n]+coinFx.seed[k],dx=Math.cos(angle),dy=Math.sin(angle),radius=.39+ease*(chip?.64:.48);
   var length=chip?.075*(1-.35*t):(.40+.10*Math.sin(n*2.1))*(1-.55*t),width=chip?.075:.14*(1-.40*t);
   var cx=dx*radius,cy=dy*radius*.70+.025*t,quad=k*8+n;
   for(var v=0;v<4;v++){
    var along=(v===0||v===3?-.5:.5)*length,across=(v<2?-.5:.5)*width;
    var x=cx+dx*along-dy*across,y=cy+dy*along+dx*across,at=quad*12+v*3;
    coinFx.pos[at]=coinFx.origin[j]+right.x*x+up.x*y;coinFx.pos[at+1]=coinFx.origin[j+1]+right.y*x+up.y*y;coinFx.pos[at+2]=coinFx.origin[j+2]+right.z*x+up.z*y;
    coinFx.fade[quad*4+v]=coinFx.life[k]>0?opacity:0;
   }
  }
 }
 coinFx.geometry.attributes.position.needsUpdate=true;coinFx.geometry.attributes.fade.needsUpdate=true;coinFx.mesh.visible=alive;
}
function magnetBurst(){
 magnetPulse=1;
 for(var i=0,n=0;i<magnetSparks.length&&n<3;i++){var s=magnetSparks[i];if(s.life<=0){s.life=.28;s.mesh.position.copy(magnetTarget);s.mesh.visible=true;n++;}}
}
function updateMagnet(dt,dz){
 if(magnetTime>0){magnetTime=Math.max(0,magnetTime-dt);if(magnetTime===0){magnetHeld.visible=false;showMagnetHUD();}}
 if(magnetPickupActive){
  magnetPickup.position.z+=dz;magnetPickup.rotation.y=Math.sin(clock*2)*.45;
  magnetPickup.position.y=magnetPickup.userData.baseY+Math.sin(clock*4)*.12;
  if(Math.abs(magnetPickup.position.z)<1.05&&Math.abs(magnetPickup.position.x-player.position.x)<.9&&Math.abs(magnetPickup.position.y-(py+1))<1){
   magnetPickupActive=false;magnetPickup.visible=false;activateMagnet();
  }else if(magnetPickup.position.z>12){magnetPickupActive=false;magnetPickup.visible=false;}
 }
 // Overlay a fixed raised right-arm pose after the animation mixer.
 // The left arm and the rest of the body retain their original animation.
 if(magnetTime>0&&magnetArm&&magnetElbow&&magnetHand){
  magnetArm.rotation.set(-.45,0,-1.15);
  magnetElbow.rotation.set(-1,0,0);
  magnetHand.rotation.set(0,.15,0);
 }
 // Follow the held pose through lane changes, jumps and rolling.
 player.updateMatrixWorld(true);
 if(magnetHand){magnetHand.getWorldPosition(magnetTarget);magnetTarget.x+=.12;magnetTarget.y+=.12;magnetTarget.z+=.2;}
 else magnetTarget.set(player.position.x+.65,py+1.05,.2);
 magnetHeld.position.copy(magnetTarget);magnetHeld.rotation.y=.25;
 magnetHeld.visible=magnetTime>0&&(magnetTime>3||Math.sin(clock*15)>-.35);
 magnetPulse=Math.max(0,magnetPulse-dt*4);magnetHeld.scale.setScalar(.42);
 magnetGlow.visible=magnetPickupActive;
 if(magnetPickupActive){magnetGlow.position.set(magnetPickup.position.x,magnetPickup.userData.baseY-.9,magnetPickup.position.z);magnetGlow.scale.setScalar(1+Math.sin(clock*4)*.12);}
 for(var k=0;k<magnetSparks.length;k++){var s=magnetSparks[k];if(s.life<=0)continue;s.life-=dt;s.mesh.visible=s.life>0;s.mesh.position.x+=Math.cos(s.phase)*dt*2;s.mesh.position.y+=dt*1.7;s.mesh.position.z+=Math.sin(s.phase)*dt*2;s.mesh.scale.setScalar(Math.max(0,s.life/.28));}
}
// Reserve an executable route, with progressively denser action gates and traffic waves.
var patternIndex=0,courseQueue=[],courseSafeLane=1,courseLastTypes=[null,null,null],courseReservations=[];
var courseTrafficLane=-1,courseLastTrafficLane=-1,courseTrafficUntil=0,courseTrafficNext=110,courseLastAction='';
function resetCourse(){
 patternIndex=0;courseQueue=[];courseSafeLane=1;courseLastTypes=[null,null,null];courseReservations=[{at:0,lane:1}];
 courseTrafficLane=courseLastTrafficLane=-1;courseTrafficUntil=0;courseTrafficNext=110;courseLastAction='';
}
function courseDifficulty(at){
 var early=Math.min(1,at/1800),late=Math.max(0,Math.min(1,(at-1800)/2700));
 return {gap:40-4*early-2*late,fill:.72+.18*early+.08*late,action:at<100?0:.30+.22*Math.min(1,(at-100)/4400),roof:.40-.03*late,traffic:.60+.25*early+.10*late};
}
// Ground gates inside a roof run are 42m apart, leaving time to finish a jump.
function roofGroundAction(lanes,safe,car,at){
 if(at+car*trainCarSpacing<100||car%2!==1)return '';
 var action=courseLastAction==='jump'?'roll':'jump';
 lanes[safe]=action==='jump'?'hurdle':'highBar';courseLastAction=action;
 return action;
}
function planCourse(at){
 courseReservations=courseReservations.filter(function(r){return r.at>at-180;});
 var activeTraffic=obstaclePool.filter(function(o){return o.active&&(o.type==='movingTrain'||o.roofTraffic);});
 // End the old wave before reserving a different lane. Parked cars and old route
 // reservations must clear before admitting traffic into the newly reserved lane.
 if(courseTrafficLane!==-1&&at>=courseTrafficUntil&&!activeTraffic.length){
  courseLastTrafficLane=courseTrafficLane;courseTrafficLane=-1;courseTrafficNext=at+100;
 }
 if(courseTrafficLane===-1&&at>=courseTrafficNext){
  var trafficChoices=[0,1,2].filter(function(l){return l!==courseSafeLane&&l!==courseLastTrafficLane;});
  courseTrafficLane=trafficChoices[Math.floor(Math.random()*trafficChoices.length)];
  courseTrafficUntil=at+220+Math.random()*40;
 }
 var candidates=[];
 for(var l=0;l<3;l++)if(l!==courseTrafficLane&&Math.abs(l-courseSafeLane)<=1&&!activeTraffic.some(function(o){return o.lane===l;}))candidates.push(l);
 // Favour a neighbouring lane more often later, without requiring two-lane leaps.
 var tuning=courseDifficulty(at),turns=candidates.filter(function(l){return l!==courseSafeLane;});
 var choices=turns.length&&Math.random()<.45+.25*Math.min(1,at/4500)?turns:candidates;
 var safe=choices[Math.floor(Math.random()*choices.length)];
 if(safe===undefined)safe=courseSafeLane;
 var previousSafe=courseSafeLane;courseSafeLane=safe;
 var gap=Math.max(34,Math.round(tuning.gap)+Math.floor(Math.random()*5)),lanes=[null,null,null];
 // Only reserve the incoming convoy; traffic already ahead cannot hit new parked cars behind it.
 var reserveTraffic=courseTrafficLane!==-1&&!activeTraffic.length;
 var options=['train','train','train','train','train','train','hurdle','hurdle','bar','highBar'];
 for(var n=0;n<3;n++)if(n!==safe&&(!reserveTraffic||n!==courseTrafficLane)&&Math.random()<tuning.fill){
  var type=options[Math.floor(Math.random()*options.length)];
  if(courseLastTypes[n]==='highBar'&&type==='hurdle')type='bar';
  lanes[n]=type;
 }
 var trafficZ=distance-at;
 if(at>180&&courseTrafficLane!==-1&&at<courseTrafficUntil&&Math.random()<tuning.traffic&&
    !courseReservations.some(function(r){return r.lane===courseTrafficLane;})&&activeTraffic.length===0&&
    !obstaclePool.some(function(o){return o.active&&o.lane===courseTrafficLane&&(o.type!=='movingTrain'||Math.abs(o.mesh.position.z-trafficZ)<trainCarSpacing+12);}))lanes[courseTrafficLane]='movingTrain';
 // Moving cars have a separate stationary access route in the adjacent lane.
 // Alternate ground jump/roll gates while the roofs remain an optional bypass.
 if(lanes.indexOf('movingTrain')!==-1){
  var convoyCars=at<900?3:4,convoyLane=courseTrafficLane;
  var accessLane=[0,1,2].filter(function(l){return l!==safe&&l!==convoyLane;})[0];
  for(var carriage=0;carriage<convoyCars;carriage++){
   var convoyLanes=[null,null,null];convoyLanes[convoyLane]='movingTrain';
   convoyLanes[accessLane]=carriage===0?'rampTrain':'train';
   var convoyAction=roofGroundAction(convoyLanes,safe,carriage,at);
   courseQueue.push({lanes:convoyLanes,gap:carriage===convoyCars-1?Math.max(38,gap):trainCarSpacing,path:convoyLane,safe:safe,action:convoyAction,roof:true,movingRoof:true,offsets:[0,0,0]});
  }
  return;
 }
 var action='';
 if(Math.random()<tuning.action){
  action=courseLastAction==='jump'?'roll':courseLastAction==='roll'?'jump':Math.random()<.5?'jump':'roll';
  lanes[safe]=action==='jump'?'hurdle':'highBar';
  // Fill the other stationary lanes so gates cannot always be bypassed by steering.
  for(n=0;n<3;n++)if(n!==safe&&(!reserveTraffic||n!==courseTrafficLane)&&!lanes[n])lanes[n]='train';
  // Leave enough time to finish the action and align for the following row at max speed.
  gap=Math.max(gap,action==='jump'?36:30);courseLastAction=action;
 }
 if(!lanes.some(function(type){return !!type;})){
  var occupiedLane=[0,1,2].filter(function(l){return l!==safe&&(!reserveTraffic||l!==courseTrafficLane);})[0];
  lanes[occupiedLane]='train';
 }
 // Keep one sign per row, favouring the mandatory jump/roll gate.
 var signLanes=[0,1,2].filter(function(l){return courseIsSign(lanes[l]);});
 var signLane=action?safe:signLanes[Math.floor(Math.random()*signLanes.length)];
 signLanes.forEach(function(l){if(l!==signLane)lanes[l]='train';});
 // Short roof runs remain an optional route; they never replace an action gate.
 if(!action&&!reserveTraffic&&lanes.indexOf('movingTrain')===-1&&Math.random()<tuning.roof){
  var roofChoices=[0,1,2].filter(function(l){return l!==safe&&l!==courseTrafficLane&&!activeTraffic.some(function(o){return o.lane===l;});});
  if(roofChoices.length){
   var roofLane=roofChoices[Math.floor(Math.random()*roofChoices.length)],cars=3+Math.floor(Math.random()*3);
   // A parallel chain keeps the same longitudinal offset through every car,
   // so the stagger never produces overlapping bodies at a roof seam.
   var parallelLane=[0,1,2].filter(function(l){return l!==safe&&l!==roofLane&&(!reserveTraffic||l!==courseTrafficLane);})[0];
   var parallel=parallelLane!==undefined,roofOffsets=[0,0,0];
   if(parallel)roofOffsets[parallelLane]=(parallelLane===previousSafe?-1:1)*(2+Math.random());
   for(var car=0;car<cars;car++){
    var rowLanes=[null,null,null];rowLanes[roofLane]=car===0?'rampTrain':'train';
    if(parallel)rowLanes[parallelLane]='train';
    var roofAction=roofGroundAction(rowLanes,safe,car,at);
    courseQueue.push({lanes:rowLanes,gap:car===cars-1?Math.max(38,gap):trainCarSpacing,path:roofLane,safe:safe,action:roofAction,roof:true,offsets:roofOffsets});
   }
   return;
  }
 }
 var offsets=[0,0,0],parked=[0,1,2].filter(function(l){return lanes[l]==='train'&&l!==previousSafe;});
 if(parked.length>1)offsets[parked[Math.floor(Math.random()*parked.length)]]=2+Math.random();
 courseQueue.push({lanes:lanes,gap:gap,path:safe,safe:safe,action:action,offsets:offsets});
}
function groundCoinFits(l,z){return !obstaclePool.some(function(o){
 if(!o.active||o.lane!==l)return false;
 var delta=z-o.mesh.position.z;
 if(o.type==='movingTrain')return true;
 if(o.type==='train'||o.type==='rampTrain')return delta> -trainHalfLength-.5&&delta<(o.type==='rampTrain'?trainRampEnd+.5:trainHalfLength+.5);
 return o.type==='hurdle'&&Math.abs(delta)<1;
});}
// Speed is linear in distance: 15 at start, 24 at 3.24 km, 36 at 8.64 km.
function courseSpeedAt(d){return d<=3240?15+9*Math.max(0,d)/3240:d<8640?24+12*(d-3240)/5400:36;}
// Exact travel/time inverses keep jump-coin arcs aligned with this distance ramp.
var courseFirstTime=360*Math.log(24/15),courseCapTime=courseFirstTime+450*Math.log(36/24);
function courseTravelAt(t){
 if(t<=courseFirstTime)return 5400*Math.expm1(t/360);
 if(t<=courseCapTime)return 3240+10800*Math.expm1((t-courseFirstTime)/450);
 return 8640+36*(t-courseCapTime);
}
function courseTimeAt(d){
 if(d<=3240)return 360*Math.log1p(d/5400);
 if(d<=8640)return courseFirstTime+450*Math.log1p((d-3240)/10800);
 return courseCapTime+(d-8640)/36;
}
function spawnJumpCoins(l,z,baseHeight){
 var centerTime=courseTimeAt(distance-z);
 var launchTime=centerTime-jumpTuning.duration/2;
 var centerDistance=courseTravelAt(centerTime),launchDistance=courseTravelAt(launchTime);
 var initialVelocity=4*jumpTuning.height/jumpTuning.duration;
 for(var sample=0;sample<6;sample++){
  var t=jumpTuning.duration*sample/5;
  var forward=courseTravelAt(launchTime+t)-launchDistance;
  coin(l,z+centerDistance-launchDistance-forward,baseHeight+.95+initialVelocity*t-.5*gravity*t*t);
 }
}
// Prioritize route gates and reuse an available compatible type if a pool is busy.
function courseIsSign(type){return type==='hurdle'||type==='bar'||type==='highBar';}
function signBlocksPlayer(type,y){
 if(type==='hurdle')return y<lowBarrierHeight;
 var height=roll?.8:1.85;
 if(type==='bar')return y<2.6&&y+height>1.77;
 return type==='highBar'&&y<highBarrierTop&&y+height>highBarrierGap;
}
function courseObstacleType(type,action,allowSigns){
 var choices=action==='roll'?['highBar','bar']:action==='jump'?['hurdle']:type==='movingTrain'||type==='rampTrain'?[type]:[type,'train','bar','hurdle','highBar'];
 for(var i=0;i<choices.length;i++)if((allowSigns||!courseIsSign(choices[i]))&&obstaclePool.some(function(o){return !o.active&&o.type===choices[i];}))return choices[i];
 return null;
}
function spawnRow(z){
 if(!courseQueue.length)planCourse(distance-z);
 var row=courseQueue.shift(),p=row.lanes.slice(),safe=[],path=row.path,offsets=(row.offsets||[0,0,0]).slice(),signCount=0;
 for(var order=0;order<3;order++){
  var n=(row.safe+order)%3;
  var movingLane=obstaclePool.some(function(o){return o.active&&o.lane===n&&o.type==='movingTrain';});
  var type=p[n];
  if(row.movingRoof&&type&&!courseIsSign(type)&&obstaclePool.some(function(o){return o.active&&o.lane===n&&(!o.roofTraffic||Math.abs(o.mesh.position.z-z)<trainCarSpacing-.1);} ))type=null;
  if(!row.movingRoof&&type==='movingTrain'&&obstaclePool.some(function(o){return o.active&&o.lane===n&&(o.type!=='movingTrain'||Math.abs(o.mesh.position.z-z)<trainCarSpacing+12);} ))type=null;
  if(movingLane&&type!=='movingTrain'&&!row.movingRoof&&obstaclePool.some(function(o){return o.active&&o.lane===n&&o.type==='movingTrain'&&Math.abs(o.mesh.position.z-(z+offsets[n]))<trainCarSpacing+2;})){p[n]=null;continue;}
  if(type)type=courseObstacleType(type,n===row.safe?row.action:'',signCount===0);
  p[n]=type;if(courseIsSign(type))signCount++;if(type!=='train')offsets[n]=0;
  // Spawn a convoy behind its current tail, including travel since the prior row.
  // World-space row spacing alone stretches the gap between moving cars.
  if(row.movingRoof&&type==='movingTrain'){
   var convoyTail=Infinity;
   obstaclePool.forEach(function(o){if(o.active&&o.type==='movingTrain'&&o.lane===n&&o.roofTraffic)convoyTail=Math.min(convoyTail,o.mesh.position.z);});
   if(convoyTail!==Infinity)offsets[n]=convoyTail-trainCarSpacing-z;
  }
  if(type){var roofTravel=row.movingRoof&&type==='movingTrain'?10:0;
   acquire(type,n,z+offsets[n],roofTravel,!!row.movingRoof);if(row.roof&&(type==='train'||type==='rampTrain'||type==='movingTrain')){
   for(var r=0;r<8;r++)coin(n,z+offsets[n]+trainHalfLength-1-r*2.4,roofHeight+.95,roofTravel);
   if(type==='rampTrain')for(var rampStep=0;rampStep<4;rampStep++){var rampZ=trainRampEnd-1-rampStep*1.92;coin(n,z+rampZ,roofHeight*(trainRampEnd-rampZ)/rampLength+.95,roofTravel);}
   if(row.roofJump)spawnJumpCoins(n,z+6,roofHeight);
  }}
  else safe.push(n);
 }
 if(!row.roof&&row.action!=='jump')for(var q=0;q<5;q++){var coinZ=z+2+q*2.4;if(groundCoinFits(path,coinZ))coin(path,coinZ);}
 // One alternate jumping arc rewards clearing a low hurdle, without forcing it.
 for(var h=0;h<3;h++)if(p[h]==='hurdle'&&groundCoinFits(h,z+2))spawnJumpCoins(h,z,0);
 if(safe.length)spawnCourseMagnet(z,safe.filter(function(l){return groundCoinFits(l,z);}),['magnet','sneakers','jetpack'][Math.floor(Math.random()*3)]);
 courseReservations.push({at:distance-z,lane:row.safe});
 patternIndex++;courseLastTypes=p.slice();
 return row.gap;
}
// Shared with the motion lab; vertical travel remains owned by game physics.
var jumpVariant=0,jumpSequence=0;
function gameplayJump(definition){
 var clip=MilkfrogMotions.build(THREE,definition);
 clip.tracks.forEach(function(track){for(var i=0;i<track.times.length;i++)track.times[i]*=jumpTuning.duration;});
 clip.duration=jumpTuning.duration;return clip;
}
function tuneRoll(source){var clip=source.clone();clip.tracks.forEach(function(track){for(var i=0;i<track.times.length;i++)track.times[i]*=rollDuration/source.duration;});clip.duration=rollDuration;return clip;}
var teioJumpResume=0,teioJumpRate=1;
function animate(name){
 if(!clips[name]||(currentAction===clips[name]&&actionName===name))return;
 restoreGlance();
 var next=clips[name],resumeTeioRun=characterId==='teio'&&name==='Run'&&actionName==='Jump';
 if(resumeTeioRun)teioJumpResume=(teioJumpResume+currentAction.time*teioJumpRate)%clips.Run.getClip().duration;
 if(characterId==='teio'&&name==='Jump'&&rootBone){
  var runDuration=clips.Run.getClip().duration;
  teioJumpResume=clips.Run.time;
  teioJumpRate=Math.sqrt(speed/12)/(sneakerTime>0?jumpTuning.duration/(2*vy/gravity):1);
  var jumpQ=new THREE.Quaternion(),jumpTilt=new THREE.Euler();
  next.getClip().tracks.forEach(function(track){if(track.name!=='root.quaternion')return;for(var i=0;i<track.times.length;i++){var t=track.times[i],phase=(teioJumpResume+t*teioJumpRate)/runDuration*Math.PI*2;jumpQ.setFromEuler(jumpTilt.set(-.035*Math.sin(Math.PI*t/next.getClip().duration),phase,0)).toArray(track.values,i*4);}});
 }
 next.reset();if(resumeTeioRun)next.time=teioJumpResume;next.setEffectiveTimeScale(1);next.setEffectiveWeight(1);next.play();
 // Keep the configured clip timeline; do not warp it during transitions.
 if(currentAction)next.crossFadeFrom(currentAction,name==='Jump'?.055:.06,false);
 currentAction=next;actionName=name;actionFinished=false;
}
var characterModel=null,characterId='milkfrog',characterAssets={},characterPending={},switchingCharacter=false;
var characterViewer=null,characterViewerRect=null;
var characterPaths={ice:'procedural-ice',bigdog:'assets/big-dog.glb',zhao:'assets/zhao-milkfrog.glb',suit:'assets/suit-milkfrog.glb',sedan:'assets/sedan.glb',jk:'assets/jk-milkfrog.glb',teio:'assets/teio-plush.glb',doubao:'assets/doubao.glb',niulai:'assets/niulai.glb',birthday:'assets/milkfrog-mobile.glb',milkfrog:'assets/milkfrog-mobile.glb',whale:'assets/blue-whale-maid.glb'};
function characterLabel(){return characterId==='ice'?'冰冰冰': characterId==='zhao'?'赵蛙':characterId==='suit'?'西装奶蛙':characterId==='sedan'?'公路之王':characterId==='jk'?'JK奶蛙':characterId==='teio'?'邦友的酒':characterId==='niulai'?'牛来':characterId==='whale'?'鲸鱼娘':characterId==='birthday'?'生日奶蛙':'奶蛙';}
function prepareCharacter(gltf){
 if(gltf.scene.userData.ice)return gltf;
 gltf.scene.traverse(function(o){if(o.isMesh){o.frustumCulled=false;var old=o.material;o.material=new THREE.MeshLambertMaterial({map:old.map,color:old.color.clone(),vertexColors:!!o.geometry.attributes.color,side:old.side,skinning:!!o.isSkinnedMesh});old.dispose();}});return gltf;
}
function cloneCharacter(source){
 var model=source.clone(true);model.traverse(function(o){if(o.isSkinnedMesh&&o.skeleton)o.bind(new THREE.Skeleton(o.skeleton.bones.map(function(b){return model.getObjectByName(b.name);}),o.skeleton.boneInverses.map(function(m){return m.clone();})),o.bindMatrix);});return model;
}
function releaseCharacter(model){if(!model)return;model.traverse(function(o){if(o.isSkinnedMesh&&o.skeleton)o.skeleton.dispose();});if(model.parent)model.parent.remove(model);}
function characterPortrait(id,gltf){
 if(!window.RunnerCharacters||typeof renderer.readRenderTargetPixels!=='function')return;
 if(id==='ice'){if(!characterViewer)characterViewer=RunnerCharacterPreview(THREE,renderer,cloneCharacter,releaseCharacter);var image=characterViewer.portrait(id,gltf);if(image)RunnerCharacters.setPortrait(id,image);return;}
 var stage=new THREE.Scene(),copy=cloneCharacter(gltf.scene),cam=new THREE.PerspectiveCamera(32,512/640,.01,10);
 stage.add(copy);stage.add(new THREE.HemisphereLight(0xffffff,0x899889,1.4));var light=new THREE.DirectionalLight(0xffffff,.8);light.position.set(2,3,4);stage.add(light);copy.updateMatrixWorld(true);var portraitCenter=new THREE.Box3().setFromObject(copy).getCenter(new THREE.Vector3());cam.position.set(portraitCenter.x+.32,portraitCenter.y+.04,2.6);if(id==='bigdog')cam.position.set(2.25,.65,2.5);cam.lookAt(portraitCenter);
 var target=new THREE.WebGLRenderTarget(512,640),previous=renderer.getRenderTarget(),color=renderer.getClearColor(new THREE.Color()),alpha=renderer.getClearAlpha();
 target.texture.encoding=THREE.sRGBEncoding;
 try{renderer.setRenderTarget(target);renderer.setClearColor(0xf2f0dc,0);renderer.clear();renderer.render(stage,cam);var bytes=new Uint8Array(512*640*4);renderer.readRenderTargetPixels(target,0,0,512,640,bytes);var c=document.createElement('canvas');c.width=512;c.height=640;var ctx=c.getContext('2d'),im=ctx.createImageData(512,640);for(var y=0;y<640;y++)im.data.set(bytes.subarray((639-y)*2048,(640-y)*2048),y*2048);ctx.putImageData(im,0,0);if(id==='bigdog'){var portrait=$('pursuer-portrait-bigdog');portrait.src=c.toDataURL('image/webp',.88);portrait.hidden=false;}else window.RunnerCharacters.setPortrait(id,c.toDataURL('image/webp',.88));}finally{renderer.setRenderTarget(previous);renderer.setClearColor(color,alpha);target.dispose();releaseCharacter(copy);}
}
function tuneMilkfrogRun(source){
 var T=THREE;
  var clip=source.clone(),q=new T.Quaternion(),e=new T.Euler();
  clip.tracks.forEach(function(track){
   if(!/\.quaternion$/.test(track.name))return;
   for(var i=0;i<track.times.length;i++){
    var phase=track.times[i]/clip.duration*Math.PI*2;
    q.fromArray(track.values,i*4);e.setFromQuaternion(q,'XYZ');
    if(/^arm_[LR]\./.test(track.name)){
     // Keep the source phase and axes; make the shoulder lead the whole arm.
     // Positive shoulder pitch swings the arm backward for this rig.
     // Keep original timing; emphasize the backward half without exaggerating the forward reach.
     e.x+=e.x>0?e.x*.15:0;
    }else if(/^ankle_[LR]\./.test(track.name)){
     // Rest feet point outward. Correct the foot's local heading before applying the original ankle pitch.
     var side=track.name.indexOf('_L')>=0?1:-1;
     q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-side*35*Math.PI/180));
     q.toArray(track.values,i*4);continue;
    }else continue;
    q.setFromEuler(e);q.toArray(track.values,i*4);
   }
  });return clip;
}
function loadCharacter(id,done,failed){
 if(id==='ice'){RunnerIceBindRenderer(renderer,THREE);var ice=RunnerIceCharacter(THREE);characterAssets.ice=ice;try{characterPortrait(id,ice);}catch(e){}done(ice);return;}
 if(id==='zhao'&&!zhaoCoinGeo){loadZhaoCoin().then(function(){loadCharacter(id,done,failed);},function(e){if(failed)failed(e);});return;}
 if(characterAssets[id]){done(characterAssets[id]);return;}
 if(characterPending[id]){characterPending[id].push([done,failed]);return;}
 characterPending[id]=[[done,failed]];var settled=false;
 function finish(g,error){if(settled)return;settled=true;clearTimeout(timer);var waiters=characterPending[id];delete characterPending[id];if(g){if(id==='milkfrog'||id==='jk'||id==='suit'||id==='zhao')g.animations=g.animations.map(function(c){return c.name==='Run'?tuneMilkfrogRun(c):c;});characterAssets[id]=id==='birthday'?g:prepareCharacter(g);try{characterPortrait(id,g);}catch(e){console.warn("Character portrait unavailable",id);}}waiters.forEach(function(pair){if(g)pair[0](g);else if(pair[1])pair[1](error);});}
 var timer=setTimeout(function(){finish(null,new Error('加载超时，请重试'));},20000);
 if(id==='birthday'){loadCharacter('milkfrog',function(base){try{finish({scene:RunnerBirthdayFrog(THREE,cloneCharacter(base.scene)),animations:base.animations});}catch(e){finish(null,e);}},function(e){finish(null,e);});return;}
 new THREE.GLTFLoader().load(characterPaths[id],function(g){finish(g);},undefined,function(e){finish(null,e);});
}
function installCharacter(id,gltf){
 if(homeScene){homeScene.dispose();homeScene=null;}
 if(mount){mount.dispose();mount=null;}
 if(mixer){mixer.stopAllAction();if(characterModel)mixer.uncacheRoot(characterModel);}
 releaseCharacter(characterModel);clips={};currentAction=null;reactionBones=[];
 var model=cloneCharacter(gltf.scene);characterModel=model;characterId=id;if(sound.musicSelect)sound.musicSelect(id);model.userData.characterId=id;model.userData.characterLogic=id==='ice'?'ice':id==='sedan'?'vehicle':id==='teio'?'plush':'skeleton';setPickupAppearance(id);
 var characterScale=modelScale*(id==='ice'?.8:1);model.scale.setScalar(characterScale);model.position.y=characterScale*.5+.09;model.rotation.y=Math.PI;rootBone=model.getObjectByName('root');player.add(model);mixer=new THREE.AnimationMixer(model);
 setupReactions(model);setupGlance(model);if(window.MilkfrogMount){mount=MilkfrogMount(THREE,player,model);mount.load();}
 gltf.animations.forEach(function(c){if(c.name==='Jump')return;if(c.name==='Roll')c=tuneRoll(c);clips[c.name]=mixer.clipAction(c);if(c.name==='Jump'||c.name==='Roll'){clips[c.name].setLoop(THREE.LoopOnce,1);clips[c.name].clampWhenFinished=true;}});
 MilkfrogMotions.definitions.forEach(function(d){var c=(id==='sedan'||id==='ice')?gltf.animations.find(function(a){return a.name==='Jump';}).clone():id==='teio'?gltf.animations.find(function(a){return a.name==='Jump';}).clone():gameplayJump(d);if(id==='teio'||id==='sedan'||id==='ice')c.name='Jump_'+d.id.toUpperCase();var a=mixer.clipAction(c);a.setLoop(THREE.LoopOnce,1);a.clampWhenFinished=true;clips[c.name]=a;});
 mixer.addEventListener('finished',function(e){if(e.action===currentAction)actionFinished=true;});
 ankleL=model.getObjectByName('ankle_L');ankleR=model.getObjectByName('ankle_R');magnetHand=model.getObjectByName('hand_R');magnetArm=model.getObjectByName('arm_R');magnetElbow=model.getObjectByName('elbow_R');loaded=true;state='ready';if(window.RunnerCharacters)window.RunnerCharacters.setCurrent(id);$('home-wallet').hidden=false;$('leaderboard-button').hidden=false;if($('character-button'))$('character-button').hidden=false;if($('character-items'))$('character-items').hidden=false;if($('settings-button'))$('settings-button').hidden=false;if($('mount-selector-button'))$('mount-selector-button').hidden=false;if($('pursuer-button'))$('pursuer-button').hidden=false;if($('fan-benefits-button'))$('fan-benefits-button').hidden=!!window.xhs||coinWallet.fanRewardClaimed();animate('Idle');if(window.MilkfrogHome){homeScene=MilkfrogHome(THREE,model,scene,gltf.animations);sceneryStarts=track.concat(decor).map(function(g){return {object:g,z:g.position.z};});player.visible=shadow.visible=false;canvas.setAttribute('aria-label',characterLabel()+(characterId==='ice'?'晶莹冰冰冰待机主页':characterId==='sedan'?'停车展示主页':characterId==='teio'?'悬浮毛笔写朋友的酒的坐姿待机主页':'用毛笔在墙上写字的待机主页'));$('game').setAttribute('data-home','true');}if(window.RunnerMaps)applyMapTheme(RunnerMaps.current());start.disabled=false;start.textContent='开始跑酷';

}
function selectMountAppearance(id){if(state!=='ready'||switchingCharacter||!mountInventory.setAppearance(id))return false;if(mount){mount.reset();mount.dispose();}mount=MilkfrogMount(THREE,player,characterModel);mount.load();showMountHUD();return true;}
var mountPreviewAssets={},mountPreviewPending={};
var pursuerPreviewAssets={},switchingPursuer=false;
var pursuerProfiles={bigdog:{source:'bigdog',bodyType:'quadruped',scale:1.82},blacksea:{source:'milkfrog',bodyType:'small',scale:modelScale},doubao:{source:'doubao',bodyType:'small',scale:modelScale*1.30}};
function loadPursuerAsset(id){return new Promise(function(resolve,reject){var profile=pursuerProfiles[id];if(!profile){reject(Error('无效追捕者'));return;}loadCharacter(profile.source,resolve,reject);});}
function loadPursuerPreview(id){return loadPursuerAsset(id).then(function(g){if(!pursuerPreviewAssets[id]){var copy=cloneCharacter(g.scene);if(id==='blacksea')applyBlackPursuer(copy);copy.userData.bodyType=pursuerProfiles[id].bodyType;pursuerPreviewAssets[id]={scene:copy,animations:g.animations};}return pursuerPreviewAssets[id];});}
function installPursuer(id,g){var model=cloneCharacter(g.scene),profile=pursuerProfiles[id];model.scale.setScalar(profile.scale);model.position.y=profile.scale*.5+.09;model.rotation.y=Math.PI;makePursuer(model,g.animations,id);releaseCharacter(model);}
function selectPursuer(id){if(state!=='ready'||switchingCharacter||switchingPursuer||!pursuerProfiles[id])return Promise.reject(Error('无法切换追捕者'));switchingPursuer=true;start.disabled=true;return loadPursuerAsset(id).then(function(g){installPursuer(id,g);}).finally(function(){switchingPursuer=false;start.disabled=false;});}
if(window.RunnerPursuers)window.RunnerPursuers.connect({canOpen:function(){return state==='ready'&&!switchingCharacter&&!switchingPursuer;},preview:loadPursuerPreview,select:selectPursuer});
function loadMountPreview(id){if(mountPreviewAssets[id])return Promise.resolve(mountPreviewAssets[id]);if(mountPreviewPending[id])return mountPreviewPending[id];var paths={pup:"assets/sunny-pup-mount.glb",polarbear:"assets/polar-bear-mount.glb"};if(!paths[id])return Promise.reject(Error("无效坐骑"));return mountPreviewPending[id]=new Promise(function(resolve,reject){new THREE.GLTFLoader().load(paths[id],function(g){delete mountPreviewPending[id];mountPreviewAssets[id]=prepareCharacter(g);
 if(!characterViewer&&typeof RunnerCharacterPreview==='function')characterViewer=RunnerCharacterPreview(THREE,renderer,cloneCharacter,releaseCharacter);
 if(characterViewer&&characterViewer.portrait){var image=characterViewer.portrait('mount-'+id,mountPreviewAssets[id]),card=$('mount-portrait-'+id);if(image&&card)card.src=image;}
 resolve(mountPreviewAssets[id]);},undefined,function(e){delete mountPreviewPending[id];reject(e);});});}
if(window.RunnerMounts)window.RunnerMounts.connect({canOpen:function(){return state==="ready"&&!switchingCharacter;},preview:loadMountPreview,select:selectMountAppearance});
if(window.RunnerCharacters)window.RunnerCharacters.connect({
 canOpen:function(){return state==='ready'&&!switchingCharacter;},
 selectMount:selectMountAppearance,
 preload:function(){Object.keys(characterPaths).forEach(function(id){loadCharacter(id,function(){},function(){});});},
 preview:function(id){return new Promise(function(resolve,reject){
  if(state!=='ready'||!characterPaths[id]){reject(new Error('当前不可预览'));return;}
  loadCharacter(id,resolve,function(){reject(new Error('角色加载失败，请重试'));});
 });},
 select:function(id){return new Promise(function(resolve,reject){
  if(state!=='ready'||switchingCharacter||!characterPaths[id]){reject(new Error('当前不可切换'));return;}
  if(!window.RunnerCharacters.owns(id)){reject(new Error('角色尚未解锁'));return;}
  if(id===characterId){resolve();return;}switchingCharacter=true;start.disabled=true;
  loadCharacter(id,function(g){try{installCharacter(id,g);resolve();}catch(e){reject(e);}finally{switchingCharacter=false;start.disabled=false;}},function(){switchingCharacter=false;start.disabled=false;reject(new Error('角色加载失败，请重试'));});
 });}
});
if(window.RunnerMaps)RunnerMaps.connect({canOpen:function(){return state==='ready'&&!switchingCharacter&&!switchingPursuer;},select:applyMapTheme});
loadCharacter('milkfrog',function(frog){
 var enemyId=window.RunnerPursuers?window.RunnerPursuers.current():'blacksea';
 function installPlayer(){var chosen=window.RunnerCharacters?window.RunnerCharacters.current():'milkfrog';function ready(g){installCharacter(chosen,g);acquire('rampTrain',1,-24);acquire('train',0,-38);acquire('bar',1,-57);for(var q=0;q<8;q++)coin(1,-6-q*2.4);}if(chosen==='milkfrog')ready(frog);else loadCharacter(chosen,ready,function(){chosen='milkfrog';ready(frog);});}
 if(enemyId==='blacksea'){installPursuer('blacksea',frog);installPlayer();}else loadPursuerAsset(enemyId).then(function(g){installPursuer(enemyId,g);installPlayer();},function(){installPursuer('blacksea',frog);if(window.RunnerPursuers)window.RunnerPursuers.setCurrent('blacksea');installPlayer();});
},function(){fail('模型加载失败，请确认资源文件完整后重试。');});
function hideSettlement(){if(window.RunnerLeaderboards)window.RunnerLeaderboards.leaveResult();$('settlement').hidden=true;$('game').setAttribute('data-settlement','false');}
function showSettlement(){hidePause();panel.hidden=true;$('settlement').hidden=false;$('game').setAttribute('data-settlement','true');if(window.RunnerLeaderboards)window.RunnerLeaderboards.showResult();}
function reset(){if(window.RunnerFanBenefits&&RunnerFanBenefits.isOpen())RunnerFanBenefits.close();if($('fan-benefits-button'))$('fan-benefits-button').hidden=true;reviveOffered=false;if(characterId==='sedan'&&window.RunnerVehiclePose)RunnerVehiclePose(characterModel,-1,rollLowDuration);if(window.RunnerMaps)RunnerMaps.close();settings.close();if($('settings-button'))$('settings-button').hidden=true;if(window.RunnerMounts)window.RunnerMounts.close(false);if($('mount-selector-button'))$('mount-selector-button').hidden=true;if(window.RunnerPursuers)window.RunnerPursuers.close(false);if($('pursuer-button'))$('pursuer-button').hidden=true;restoreGlance();glanceNext=nextGlanceDelay();glanceElapsed=-1;glanceWeight=0;resetCoinFeedback();if(window.RunnerCharacters)window.RunnerCharacters.close(false);if($('character-button'))$('character-button').hidden=true;if($('character-items'))$('character-items').hidden=true;coinWallet.flush();RunnerStorage.flush().catch(function(){});$('home-wallet').hidden=true;hidePause();$('leaderboard-button').hidden=true;if(window.RunnerLeaderboards)window.RunnerLeaderboards.close(false);hideSettlement();if(window.RunnerLeaderboards)window.RunnerLeaderboards.beginRun();sound.stop();sound.musicPlay(true);mountInventory.beginRun();resetMount();if(homeScene){homeCameraBlend=state==='ready'?1:0;homeCameraFrom=homeScene.camera.position.clone();homeCameraRotation=homeScene.camera.quaternion.clone();homeScene.setActive(false);}player.visible=shadow.visible=true;canvas.setAttribute('aria-label','三轨道跑酷游戏');$('home-return').hidden=true;$('game').setAttribute('data-home','false');resetPowers();resetMagnet();cancelSwipe();jumpSequence=0;jumpVariant=0;airborne=false;supportHeight=0;cameraLift=0;cameraSide=0;cameraJumpLift=0;shoeJumpCamera=false;shoeTakeoffY=0;camera.position.set(0,cameraBaseY,cameraZ);camera.lookAt(0,cameraAimY,cameraAimZ);queuedRoll=false;actionFinished=false;time=distance=coins=py=vy=roll=spawn=0;speed=courseSpeedAt(0);lane=1;resetCourse();player.position.set(0,0,0);obstaclePool.concat(coinPool).forEach(function(o){o.active=false;o.mesh.visible=false;});var nextCourse=32;while(nextCourse<=122){nextCourse+=spawnRow(-nextCourse);}spawn=nextCourse-122;state='running';resetPursuit();panel.hidden=true;animate('Run');var trial=/[?&]try=(sneakers|jetpack)(?:&|$)/.exec(location.search||'');if(trial){magnetPickupActive=false;magnetPickup.visible=false;placePower(trial[1],1,-7);}updateHUD();}
function end(kind){if(window.__NW_GOD)return;if(state!=='running')return;if(mountProtect())return;resetCoinFeedback();coinWallet.flush();RunnerStorage.flush().catch(function(){});sound.musicPause();resetMount();$('home-return').hidden=true;impact(true,0,kind);deathDelay=.7;pursuitCaught=true;player.rotation.z=0;resetPowers();resetMagnet();updateHUD();state='over';showMountHUD();if(currentAction)currentAction.paused=true;}
function finalizeDeath(){
 if(state!=='over')return;$('home-return').hidden=false;
 var isRecord=Math.floor(distance)>best;best=Math.max(best,Math.floor(distance));$('settlement-distance').textContent='本局里程：'+formatDistance(distance)+'km';$('settlement-best').textContent='当前记录：'+formatDistance(best)+'km';$('settlement-record-icon').hidden=!isRecord;$('settlement-coins').textContent=coins;if(window.RunnerLeaderboards)window.RunnerLeaderboards.prepareResult(distance,coins);try{RunnerStorage.setItem('milkfrog-best',best);}catch(e){}panel.hidden=true;panel.querySelector('.eyebrow').textContent='休息一下，再出发';panel.querySelector('h1').innerHTML='被追上了，<br><em>再跑一次。</em>';$('message').textContent='正面撞击会被抓；擦碰后稳住，连续擦碰也会被抓。';$('result').hidden=false;$('result').textContent=formatDistance(distance)+' km  /  '+coins+' 金币';start.textContent='再跑一次  →';
 RunnerStorage.flush().catch(function(){});showSettlement();
}
function deathDecision(){
 if(!reviveOffered&&window.RunnerRevive){reviveOffered=true;RunnerRevive.offer(revivePlayer,finalizeDeath);}else finalizeDeath();
}
function revivePlayer(){
 if(state!=='over')return;state='reviving';deathDelay=impactTime=hitFreeze=0;impactFatal=false;$('impact-feedback').style.opacity=0;
 hideSettlement();hidePause();$('result').hidden=true;$('home-return').hidden=true;cancelSwipe();
 py=vy=roll=0;airborne=false;supportHeight=0;queuedRoll=actionFinished=false;cameraLift=cameraSide=cameraJumpLift=0;
 player.position.set(laneX[lane],0,0);player.rotation.set(0,0,0);resetPursuit();pursuitGap=12;pursuitIntro=0;pursuer.position.z=12;pursuer.visible=false;
 obstaclePool.forEach(function(o){if(o.active&&o.mesh.position.z>-45&&o.mesh.position.z<10){o.active=false;o.mesh.visible=false;}});
 if(characterId==='sedan'&&window.RunnerVehiclePose)RunnerVehiclePose(characterModel,-1,rollLowDuration);
 mixer.stopAllAction();actionName='';currentAction=null;animate('Run');mixer.update(0);updateHUD();
 RunnerRevive.countdown(function(){if(state!=='reviving')return;state='running';sound.musicPlay(false);showMountHUD();});
}

function hidePause(){$('pause-menu').hidden=true;}
function pause(){
 if(state!=='running'&&state!=='paused')return;
 cancelSwipe();
 if(state==='running'){
  coinWallet.flush();RunnerStorage.flush().catch(function(){});sound.stop();sound.musicPause();state='paused';showMountHUD();$('toast').textContent='';
  panel.hidden=true;$('pause-menu').hidden=false;
  if($('pause-resume').focus)$('pause-resume').focus({preventScroll:true});
 }else{
  sound.musicPlay(false);state='running';hidePause();showMountHUD();
  if($('pause').focus)$('pause').focus({preventScroll:true});
 }
}
$('home-return').onclick=function(){if(state!=='paused'&&state!=='over')return;resetCoinFeedback();coinWallet.flush();RunnerStorage.flush().catch(function(){});showHomeWallet();$('home-wallet').hidden=false;sound.musicPause();hidePause();hideSettlement();resetMount();resetPowers();resetMagnet();cancelSwipe();impactTime=hitFreeze=deathDelay=0;impactFatal=false;$('impact-feedback').style.opacity=0;state='ready';$('leaderboard-button').hidden=false;if($('character-button'))$('character-button').hidden=false;if($('character-items'))$('character-items').hidden=false;if($('settings-button'))$('settings-button').hidden=false;if($('mount-selector-button'))$('mount-selector-button').hidden=false;if($('pursuer-button'))$('pursuer-button').hidden=false;if($('fan-benefits-button'))$('fan-benefits-button').hidden=!!window.xhs||coinWallet.fanRewardClaimed();showMountHUD();if(homeScene){homeScene.setActive(true);sceneryStarts.forEach(function(s){s.object.position.z=s.z;});obstaclePool.concat(coinPool).forEach(function(o){o.active=false;o.mesh.visible=false;});acquire('train',0,-38);acquire('train',2,-54);player.visible=shadow.visible=pursuer.visible=false;}canvas.setAttribute('aria-label',characterLabel()+(characterId==='ice'?'晶莹冰冰冰待机主页':characterId==='sedan'?'停车展示主页':characterId==='teio'?'悬浮毛笔写朋友的酒的坐姿待机主页':'用毛笔在墙上写字的待机主页'));$('game').setAttribute('data-home',homeScene?'true':'false');$('home-return').hidden=true;$('result').hidden=true;panel.hidden=false;start.textContent='开始跑酷';};
start.onclick=function(){sound.unlock();if(state==='error'){location.reload();return;}if(!loaded||switchingCharacter||switchingPursuer||(window.RunnerCharacters&&window.RunnerCharacters.isOpen()))return;if(state==='paused')pause();else if(state==='ready'&&homeScene){reset();state='intro';showMountHUD();homeScene.setActive(true);homeScene.update(0);player.visible=shadow.visible=false;$('game').setAttribute('data-home','true');panel.hidden=true;homeScene.beginDeparture(pursuer,pursuitMixer,advanceOpeningWorld);}else if(state!=='intro')reset();};$('settlement-home').onclick=function(){$('home-return').onclick();};$('settlement-retry').onclick=function(){if(state==='over')start.onclick();};$('pause').onclick=pause;$('pause-resume').onclick=function(){if(state==='paused')pause();};$('pause-home').onclick=function(){if(state==='paused')$('home-return').onclick();};if($('mount-button'))$('mount-button').onclick=summonMount;
// Bring the course up to running speed during the final camera follow.
function advanceOpeningWorld(dz){
 if(dz<=0)return;
 homeScene.advance(dz);spawn-=dz;
 track.forEach(function(g){g.position.z+=dz;if(g.position.z>20)g.position.z-=140;});
 decor.forEach(function(g){g.position.z+=dz;if(g.position.z>20)g.position.z-=144;});
 obstaclePool.concat(coinPool).forEach(function(o){if(o.active)o.mesh.position.z+=dz;});
 if(magnetPickupActive)magnetPickup.position.z+=dz;
 if(powerPickupActive)powerPickupMesh.position.z+=dz;
}
function move(dir){
 if(state!=='running')return;
 if(jetMode==='landing')return;
 if(dir==='left')lane=Math.max(0,lane-1);
 if(dir==='right')lane=Math.min(2,lane+1);
 if(jetMode)return;
 if(dir==='jump'&&!airborne){sound.play('jump');shoeJumpCamera=sneakerTime>0;shoeTakeoffY=py;airborne=true;vy=sneakerTime>0?Math.sqrt(2*gravity*sneakerHeight):4*jumpTuning.height/jumpTuning.duration;jumpVariant=jumpSequence%3;jumpSequence++;clips.Jump=clips['Jump_'+['A','B','C'][jumpVariant]];animate('Jump');if(sneakerTime>0)currentAction.setEffectiveTimeScale(jumpTuning.duration/(2*vy/gravity));}
 if(dir==='roll'){
  if(airborne){vy=-22;if(mountActive){queuedRoll=true;return;}}
  sound.play('roll');
  if(actionName==='Roll'){currentAction.reset();currentAction.play();actionFinished=false;}
  else animate('Roll');
 }
}
function key(e){if(window.RunnerFanBenefits&&RunnerFanBenefits.isOpen())return;if((window.RunnerPursuers&&window.RunnerPursuers.isOpen())||settings.isOpen()||(window.RunnerMounts&&window.RunnerMounts.isOpen()))return;if(window.RunnerCharacters&&window.RunnerCharacters.isOpen())return;if(state==='paused'&&e.target&&(e.target.id==='pause-resume'||e.target.id==='pause-home')&&(e.key===' '||e.key==='Enter'))return;if((window.RunnerLeaderboards&&window.RunnerLeaderboards.isOpen())||(e.target&&(e.target.id==='settings-button'||e.target.id==='leaderboard-button'||e.target.id==='character-button'||e.target.id==='character-items'||e.target.id==='settlement-rank-retry'||e.target.id==='mount-button')))return;if((e.key==='b'||e.key==='B')&&!e.repeat){e.preventDefault();summonMount();return;}var map={ArrowLeft:'left',a:'left',A:'left',ArrowRight:'right',d:'right',D:'right',ArrowUp:'jump',w:'jump',W:'jump',' ':'jump',ArrowDown:'roll',s:'roll',S:'roll'};if(map[e.key]){e.preventDefault();if(!e.repeat)move(map[e.key]);}if(e.key==='Escape'||e.key==='p')pause();}
window.addEventListener('keydown',key);
// Listen on the whole play area so HUD/header overlays do not swallow swipes.
var touchArea=$('game'),tx=0,ty=0,touching=false,touchId=null,lastTouchTime=0;
function cancelSwipe(){touching=false;touchId=null;}
function swipeBlocked(target){while(target&&target!==touchArea){if(target.tagName==='BUTTON'||target.id==='panel')return true;target=target.parentNode;}return false;}
function swipePoint(list){for(var i=0;i<list.length;i++)if(list[i].identifier===touchId)return list[i];return null;}
function consumeSwipe(point){
 if(!touching||!point||state!=='running')return;
 var dx=point.clientX-tx,dy=point.clientY-ty,ax=Math.abs(dx),ay=Math.abs(dy);
 var threshold=Math.max(18,Math.min(28,window.innerWidth*.045));
 if(Math.max(ax,ay)<threshold||Math.max(ax,ay)<Math.min(ax,ay)*1.15)return;
 mountTap=0;cancelSwipe();move(ax>ay?(dx>0?'right':'left'):(dy>0?'roll':'jump'));
}
touchArea.addEventListener('touchstart',function(e){
 lastTouchTime=Date.now();cancelSwipe();if(state!=='running'||e.touches.length!==1||swipeBlocked(e.target))return;
 var point=e.touches[0];tx=point.clientX;ty=point.clientY;touchId=point.identifier;touching=true;
},{passive:true});
touchArea.addEventListener('touchmove',function(e){
 if(e.touches.length!==1){cancelSwipe();return;}
 if(state==='running'&&!swipeBlocked(e.target)&&e.cancelable)e.preventDefault();
 consumeSwipe(swipePoint(e.touches));
},{passive:false});
touchArea.addEventListener('touchend',function(e){var tap=touching;consumeSwipe(swipePoint(e.changedTouches));if(tap&&touching){var now=Date.now();if(now-mountTap<300){summonMount();mountTap=0;}else mountTap=now;}cancelSwipe();},{passive:true});
touchArea.addEventListener('touchcancel',cancelSwipe,{passive:true});
// Responsive browser previews may still deliver mouse events, not touch events.
// Ignore compatibility mouse events immediately following a real touch.
touchArea.addEventListener('mousedown',function(e){
 if(e.button!==0||Date.now()-lastTouchTime<800||state!=='running'||swipeBlocked(e.target))return;
 cancelSwipe();tx=e.clientX;ty=e.clientY;touchId='mouse';touching=true;e.preventDefault();
});
window.addEventListener('mousemove',function(e){
 if(touchId!=='mouse')return;
 if(e.buttons===0){cancelSwipe();return;}
 consumeSwipe(e);
});
window.addEventListener('mouseup',function(e){if(touchId==='mouse'){consumeSwipe(e);cancelSwipe();}});
touchArea.addEventListener('dblclick',function(e){if(Date.now()-lastTouchTime>800&&!swipeBlocked(e.target))summonMount();});
window.addEventListener('blur',cancelSwipe);

Array.prototype.forEach.call(document.querySelectorAll('[data-move]'),function(b){b.onclick=function(){move(b.getAttribute('data-move'));};});
document.addEventListener('visibilitychange',function(){if(document.hidden&&state==='running')pause();last=0;});
canvas.addEventListener('webglcontextlost',function(e){e.preventDefault();if(state==='running')pause();fail('图形上下文已中断，请重新加载恢复游戏。');});
// One shared GPU bend: physics stays straight; the first 14 metres stay unchanged.
var roadCurve={value:new THREE.Vector2()},roadFade={value:0};
function installRoadBend(){
 var seen=new Set();
 scene.traverse(function(o){if(!o.isMesh||o.material===cloudMaterial||o.material===skyMaterial)return;
  var list=Array.isArray(o.material)?o.material:[o.material];
  list.forEach(function(m){if(seen.has(m))return;seen.add(m);var original=m.onBeforeCompile;
   m.onBeforeCompile=function(shader){
    if(original)original.call(m,shader);
    shader.uniforms.roadCurve=roadCurve;shader.uniforms.roadFade=roadFade;
    shader.vertexShader='uniform vec2 roadCurve;uniform float roadFade;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',
     'vec4 roadWorld=modelMatrix*vec4(transformed,1.0);float roadDepth=clamp(-roadWorld.z-14.0,0.0,125.0);roadWorld.xy+=roadCurve*roadDepth*roadDepth*roadFade;vec4 mvPosition=viewMatrix*roadWorld;gl_Position=projectionMatrix*mvPosition;');
   };m.customProgramCacheKey=function(){return 'road-bend-v1';};m.needsUpdate=true;
  });
 });
 // Only 27 baked scenery meshes; keep warped edges from being culled by straight bounds.
 track.concat(decor).forEach(function(g){g.traverse(function(o){if(o.isMesh)o.frustumCulled=false;});});ground.frustumCulled=false;
}
function updateRoadBend(){
 roadFade.value=(state==='ready'||state==='intro'||state==='loading')?0:Math.min(1,distance/35);
 roadCurve.value.set(.0007*Math.sin(distance/170+.35),.00055*Math.sin(distance/65));
}
installRoadBend();
function resize(){var w=window.innerWidth,h=window.innerHeight;var menuTransform='translate(-50%,-50%) scale('+Math.min(w/720,h/1280)+')';$('settlement-canvas').style.transform=menuTransform;$('pause-canvas').style.transform=menuTransform;var mode=settings.mode(),ratio=mode==='high'?2:mode==='low'?.75:quality<1?.75:1.25,budget=mode==='high'?3000000:mode==='low'||quality<1?1000000:2000000;renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,ratio,Math.sqrt(budget/(w*h))));renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w/h<.7?58:54;camera.updateProjectionMatrix();if(homeScene)homeScene.resize(w,h);}window.addEventListener('resize',resize);settings.subscribe(function(){slowFrames=0;quality=settings.mode()==='low'?.75:1;resize();});resize();
function updateHUD(){showMountHUD();showMagnetHUD();showPowerHUD();$('distance').innerHTML=formatDistance(distance)+'<span> km</span>';$('coins').textContent=coins;}
function update(dt){
 clock+=dt;
 if(state==='paused'||state==='error')return;
 if(hitFreeze>0){hitFreeze=Math.max(0,hitFreeze-dt);return;}
 restoreGlance();
 if(currentAction&&actionName==='Run'&&state==='running')currentAction.setEffectiveTimeScale(Math.sqrt(speed/12));
 if(mixer&&state!=='over')mixer.update(dt);
 if(state==='running'&&actionFinished&&(!airborne||actionName==='Roll'))animate('Run');
 roll=actionName==='Roll'&&currentAction.time<rollLowDuration?1:0;
 if(characterId==='sedan'&&window.RunnerVehiclePose)RunnerVehiclePose(characterModel,actionName==='Roll'?currentAction.time:-1,rollLowDuration);
 if(state!=='running'){if(state==='over')updatePursuit(dt);return;}
 mountGrace=Math.max(0,mountGrace-dt);
 lastStep=dt;time+=dt;var jetBoost=jetSpeedMultiplier(),nextDistance=courseTravelAt(courseTimeAt(distance)+dt*jetBoost),dz=nextDistance-distance;distance=nextDistance;speed=courseSpeedAt(distance)*jetBoost;spawn-=dz;if(homeScene)homeScene.advance(dz);
 var previousX=player.position.x;
 player.position.x+=(laneX[lane]-player.position.x)*Math.min(1,dt*16);

 track.forEach(function(g){g.position.z+=dz;if(g.position.z>20)g.position.z-=140;});decor.forEach(function(g){g.position.z+=dz;if(g.position.z>20)g.position.z-=144;});
 // Keep ground as a fallback; surfaces above the feet are obstacles, not support.
 for(var j=0;j<obstaclePool.length;j++){var o=obstaclePool[j];if(!o.active)continue;o.step=dz+(o.travelSpeed||0)*dt;o.mesh.position.z+=o.step;if(o.mesh.position.z>16){o.active=false;o.mesh.visible=false;}}
 if(spawn<=0){spawn+=spawnRow(-122-spawn);}
 // Dismount grace skips damage only; flight alone owns vertical motion.
 var flightProtected=updatePowers(dt,dz);
 // Resolve the side crossed during a lane change before checking frontal hits.
 // Signs share the existing forgiving .86 lateral boundary with their front.
 if(!flightProtected&&mountGrace<=0)for(j=0;j<obstaclePool.length;j++){
  o=obstaclePool[j];if(!o.active)continue;var sign=courseIsSign(o.type);
  if(!sign&&o.type!=='train'&&o.type!=='rampTrain'&&o.type!=='movingTrain')continue;
  var contactWidth=sign?.86:(o.type==='rampTrain'&&o.mesh.position.z< -trainHalfLength?.96:1.025)+.45;
  var beforeX=Math.abs(previousX-o.mesh.position.x),afterX=Math.abs(player.position.x-o.mesh.position.x);
  if(beforeX>=contactWidth&&afterX<contactWidth){
   var fraction=(beforeX-contactWidth)/(beforeX-afterX);
   var contactZ=o.mesh.position.z-o.step*(1-fraction),sideTop=0;
   if(!sign&&contactZ>=-trainHalfLength&&contactZ<=trainHalfLength)sideTop=roofHeight;
   else if(o.type==='rampTrain'&&contactZ>=-trainRampEnd&&contactZ< -trainHalfLength)sideTop=roofHeight*(contactZ+trainRampEnd)/rampLength;
   var contactY=airborne?py+vy*dt*fraction-.5*gravity*dt*dt*fraction*fraction:py;
   var sideHit=sign?contactZ>=-.25-runnerFront&&contactZ<.5&&signBlocksPlayer(o.type,contactY):sideTop>0&&contactY<sideTop-.10;
   if(sideHit){
    player.position.x=previousX+(player.position.x-previousX)*fraction;
    stumble(o,previousX);if(state==='over')return;break;
   }
  }
 }
 var oldY=py,wasGrounded=!airborne,surface=0,previousSurface=0;
 for(j=0;j<obstaclePool.length;j++){
  o=obstaclePool[j];if(!o.active||Math.abs(o.mesh.position.x-player.position.x)>.93)continue;
  var z=o.mesh.position.z;
  // Roof support and frontal collision use the same leading body boundary.
  // A ramp keeps its sloped entrance instead of acquiring a vertical front.
  var roofFront=o.type==='rampTrain'?-trainHalfLength:-trainFront-runnerFront;
  var roofPrevious=o.type==='rampTrain'?Math.min(roofHeight,Math.max(0,roofHeight*(z-(o.step||0)+trainRampEnd)/rampLength)):roofHeight;
  if((o.type==='train'||o.type==='rampTrain'||o.type==='movingTrain')&&z>=roofFront&&z<=trainHalfLength&&oldY>=roofPrevious-.10&&roofHeight>surface){surface=roofHeight;previousSurface=roofPrevious;}
  if(o.type==='rampTrain'&&z>=-trainRampEnd&&z< -trainHalfLength){var rampY=roofHeight*(z+trainRampEnd)/rampLength;var previousRampY=Math.max(0,rampY-(o.step||0)*roofHeight/rampLength);if(oldY>=previousRampY-.10&&rampY>surface){surface=rampY;previousSurface=previousRampY;}}
 }
 if(flightProtected){surface=0;}
 else if(wasGrounded&&surface>=py-.10&&surface<=py+Math.max(.2,dz*roofHeight/rampLength+.12)){
  py=surface;vy=0;airborne=false;
 }else{
  if(!airborne){airborne=true;vy=0;}
  py+=vy*dt-.5*gravity*dt*dt;vy-=gravity*dt;
  // Contact is relative to the rising slope, not just world-space vy.
  // The slope may catch descending feet even while world-space vy is positive.
  if(py<=surface&&oldY>=previousSurface-.10&&(vy<=0||surface>previousSurface)){py=surface;vy=0;airborne=false;if(actionName==='Jump')animate('Run');}
 }
 // Numerical safety net: the course has no pits below its ground plane.
 if(py<0){py=0;vy=0;airborne=false;if(actionName==='Jump')animate('Run');}
 if(queuedRoll&&!airborne){queuedRoll=false;if(mountActive){sound.play('roll');animate('Roll');roll=1;}}
 supportHeight=surface;
 player.position.y=py;
 shadow.position.set(player.position.x,surface+.06,0);shadow.scale.setScalar(Math.max(.35,1-Math.max(0,py-surface)*.12));
 // Keep jumps above the current camera baseline fixed. Once the runner drops
 // below it, follow during the fall instead of waiting for ground contact.
 var targetLift=py*(jetMode?.95:1);
 if(shoeJumpCamera&&airborne&&!jetMode&&py>=shoeTakeoffY){cameraLift+=(shoeTakeoffY-cameraLift)*(1-Math.exp(-9*dt));}
 else if(jetMode)cameraLift+=(targetLift-cameraLift)*Math.min(1,dt*7);
 else if(!airborne||(vy<0&&py<cameraLift)){
  var follow=targetLift<cameraLift?1-Math.exp(-10*dt):Math.min(1,dt*7);
  cameraLift+=(targetLift-cameraLift)*follow;
 }
 // A super jump gets partial tracking above its takeoff surface. Latch the
 // takeoff type so expiring shoes cannot cut the camera motion in mid-air.
 if(jetMode||!airborne)shoeJumpCamera=false;
 var jumpLiftTarget=shoeJumpCamera?Math.max(0,py-shoeTakeoffY-1)*.48:0;
 cameraJumpLift+=(jumpLiftTarget-cameraJumpLift)*(1-Math.exp(-(jumpLiftTarget<cameraJumpLift?14:9)*dt));
 // Translate camera and aim together: lateral parallax without lane-change yaw.
 cameraSide+=(player.position.x*.68-cameraSide)*(1-Math.exp(-9*dt));
 camera.position.set(cameraSide,cameraBaseY+cameraLift+cameraJumpLift,cameraZ);
 camera.lookAt(cameraSide,cameraAimY+cameraLift+cameraJumpLift,cameraAimZ);
 if(homeCameraBlend>0){homeCameraBlend=Math.max(0,homeCameraBlend-dt/1.0);var blend=homeCameraBlend*homeCameraBlend*(3-2*homeCameraBlend);camera.position.lerp(homeCameraFrom,blend);camera.quaternion.slerp(homeCameraRotation,blend);}
 if(!flightProtected&&mountGrace<=0)for(j=0;j<obstaclePool.length;j++){
  o=obstaclePool[j];if(!o.active||Math.abs(o.mesh.position.x-player.position.x)>=.86)continue;z=o.mesh.position.z;
  if((o.type==='train'||o.type==='movingTrain')&&z>=-trainFront-runnerFront&&z<trainHalfLength&&py<roofHeight-.12){stopAtContact(o,-trainFront-runnerFront);return;}
  if(o.type==='rampTrain'&&Math.abs(z)<trainHalfLength&&py<roofHeight-.12){end();return;}
  if(o.type==='rampTrain'&&z>=-trainRampEnd&&z< -trainHalfLength&&py<roofHeight*(z+trainRampEnd)/rampLength-.12){end();return;}
  if(z>=-.25-runnerFront&&z<.5){
   if(signBlocksPlayer(o.type,py)){stopAtContact(o,-.25-runnerFront);return;}
  }
 }
 updatePursuit(dt);
 if(mount)mount.update(dt,mountActive,!!roll,airborne,speed,magnetTime>0,vy);
 updateGlance(dt);
 updateMagnet(dt,dz);
 updatePowerVisuals();
 for(j=0;j<coinPool.length;j++){
  var c=coinPool[j];if(!c.active)continue;
  c.mesh.rotation.y=clock*2;
  if(!c.pulling){
   c.mesh.position.z+=dz+(c.travelSpeed||0)*dt;
   // Shoes pull coins beneath the jump in this lane; magnets retain their wider reach.
   var shoePull=sneakerTime>0&&!jetMode&&airborne&&!c.sky&&Math.abs(c.mesh.position.x-player.position.x)<.85&&c.mesh.position.y<py+.95&&c.mesh.position.z> -3&&c.mesh.position.z<1.5;
   var magnetPull=magnetTime>0&&c.mesh.position.z> -9&&c.mesh.position.z<2&&Math.abs(c.mesh.position.y-(py+.95))<magnetVerticalRange;
   if(shoePull||magnetPull){
    c.pulling=true;c.pullTime=0;
    c.fromX=c.mesh.position.x;c.fromY=c.mesh.position.y;c.fromZ=c.mesh.position.z;
   }
  }
  if(c.pulling){
   c.pullTime+=dt;var pull=Math.min(1,c.pullTime/.32),ease=pull*pull;
   c.mesh.position.set(c.fromX+(magnetTarget.x-c.fromX)*ease,c.fromY+(magnetTarget.y-c.fromY)*ease+Math.sin(pull*Math.PI)*.5,c.fromZ+(magnetTarget.z-c.fromZ)*ease);
   c.mesh.rotation.y=clock*12;c.mesh.scale.setScalar(1-pull*.3);
   if(pull>=1){c.active=false;c.pulling=false;c.mesh.visible=false;coins++;coinWallet.add(1);sound.play('coin');coinFeedback(c.mesh.position);magnetBurst();}
  }else if(c.mesh.position.z>12){c.active=false;c.mesh.visible=false;}
  else if(Math.abs(c.mesh.position.z)<.85&&Math.abs(c.mesh.position.x-player.position.x)<.85&&Math.abs(c.mesh.position.y-(py+.95))<.8){c.active=false;c.mesh.visible=false;coins++;coinWallet.add(1);sound.play('coin');coinFeedback(c.mesh.position);}
 }
 updateCoinFeedback(dt);
 uiTime+=dt;if(uiTime>.1){uiTime=0;updateHUD();}
}
function frame(ms){if($('map-button'))$('map-button').hidden=state!=='ready';raf=requestAnimationFrame(frame);if(Math.floor(ms/1000)!==Math.floor(last/1000)&&window.demoStats)canvas.setAttribute('data-diagnostics',JSON.stringify(window.demoStats()));if(document.hidden){last=0;return;}var raw=last?(ms-last)/1000:0;last=ms;var dt=Math.min(raw,.04);if(window.RunnerRevive)RunnerRevive.tick(Math.min(raw,1));if(raw>.027&&raw<.2)slowFrames++;else slowFrames=Math.max(0,slowFrames-1);if(settings.mode()==='auto'&&slowFrames>100&&quality===1){quality=.75;renderer.setPixelRatio(.75);resize();}if(state==='ready'&&window.RunnerCharacters&&window.RunnerCharacters.isOpen()&&window.RunnerCharacterPreview){
 if(window.RunnerCharacters.isItemShopOpen&&window.RunnerCharacters.isItemShopOpen()){if(characterViewer)characterViewer.clear();renderer.setClearColor(0xe6eddd,1);renderer.clear();return;}
 if(!characterViewer)characterViewer=RunnerCharacterPreview(THREE,renderer,cloneCharacter,releaseCharacter);
 var previewId=window.RunnerCharacters.previewed();
 if(characterAssets[previewId]){characterViewer.select(previewId,characterAssets[previewId]);characterViewerRect=$('character-preview').getBoundingClientRect();characterViewer.render(dt,characterViewerRect);}return;
 }
 if(state==='ready'&&window.RunnerMounts&&window.RunnerMounts.isOpen()&&typeof RunnerCharacterPreview==='function'){
 if(!characterViewer)characterViewer=RunnerCharacterPreview(THREE,renderer,cloneCharacter,releaseCharacter);
 var mountView=window.RunnerMounts.previewed();if(mountPreviewAssets[mountView]){characterViewer.select('mount-'+mountView,mountPreviewAssets[mountView]);characterViewer.render(dt,$('mount-preview').getBoundingClientRect());}else{renderer.setClearColor(0xe6eddd,1);renderer.clear();}return;
 }
 if(state==='ready'&&window.RunnerPursuers&&window.RunnerPursuers.isOpen()&&typeof RunnerCharacterPreview==='function'){
 if(!characterViewer)characterViewer=RunnerCharacterPreview(THREE,renderer,cloneCharacter,releaseCharacter);
 var pursuerView=window.RunnerPursuers.previewed();if(pursuerPreviewAssets[pursuerView]){characterViewer.select('pursuer-'+pursuerView,pursuerPreviewAssets[pursuerView]);characterViewer.render(dt,$('pursuer-preview').getBoundingClientRect());}else{renderer.setClearColor(0xe6eddd,1);renderer.clear();}return;
 }
 if(characterViewer){characterViewer.clear();characterViewer=null;}
 if(state==='ready'&&homeScene){roadFade.value=0;homeScene.update(dt);renderWorld(homeScene.camera,dt);return;}if(state==='intro'&&homeScene){roadFade.value=0;if(homeScene.departure(dt,camera)){var introRunTime=homeScene.runTime();pursuitGap=pursuer.position.z;homeScene.setActive(false);state='running';player.visible=shadow.visible=true;homeCameraBlend=0;$('game').setAttribute('data-home','false');canvas.setAttribute('aria-label','三轨道跑酷游戏');if(currentAction){Object.keys(clips).forEach(function(k){if(clips[k]!==currentAction)clips[k].stop();});currentAction.stopFading().setEffectiveWeight(1);currentAction.time=introRunTime;mixer.update(0);}renderWorld(camera,dt);}else renderWorld(homeScene.camera,dt);return;}update(dt);updateImpact(dt);updateRoadBend();var shake=impactTime>0&&state!=='paused'?Math.sin((impactLength-impactTime)*55)*(reactionKind==='mount'?.20:.075)*Math.pow(impactTime/impactLength,reactionKind==='mount'?2:1):0;var recoil=reactionKind==='mount'&&impactTime>0?.48*Math.sin(Math.PI*(1-impactTime/impactLength)):0;camera.position.x+=shake;camera.position.y+=shake*.45;player.position.z+=recoil;renderWorld(camera,dt);player.position.z-=recoil;camera.position.y-=shake*.45;camera.position.x-=shake;if(Math.floor(ms/1000)!==Math.floor((ms-raw*1000)/1000))canvas.setAttribute('data-diagnostics',JSON.stringify(window.demoStats()));}
raf=requestAnimationFrame(frame);
window.addEventListener('pagehide',function(){cancelAnimationFrame(raf);});window.addEventListener('pageshow',function(e){if(e.persisted){last=0;raf=requestAnimationFrame(frame);}});
// Read-only diagnostics for verifying resource budgets and game state.
window.demoStats=function(){return{state:state,map:currentMapTheme?currentMapTheme.id:'town',character:characterId,pursuer:pursuer.userData.pursuerId||'blacksea',pursuerBodyType:pursuer.userData.bodyType||'small',mountItems:mountInventory.remaining(),mountUsed:mountInventory.usedThisRun(),mountActive:mountActive,mountSuspended:mountSuspended,pursuit:pursuitCaught?'caught':pursuitDanger>0?'close':pursuitIntro>0?'intro':'distant',pursuitSeconds:pursuitDanger,distance:distance,speed:speed,coins:coins,lane:lane,height:py,airborne:airborne,supportHeight:supportHeight,verticalSpeed:vy,rolling:roll>0,action:actionName,jumpVariant:jumpVariant+1,cameraSide:cameraSide,actionTime:currentAction?currentAction.time:0,actionDuration:currentAction?currentAction.getClip().duration:0,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,textures:renderer.info.memory.textures,geometries:renderer.info.memory.geometries,quality:quality,qualityMode:settings.mode(),pixelRatio:renderer.getPixelRatio?renderer.getPixelRatio():null,magnetSeconds:magnetTime,magnetPickup:magnetPickupActive,sneakerSeconds:sneakerTime,jetpackSeconds:jetTime,flight:jetMode,powerPickup:powerPickupActive?powerPickupType:null,animations:Object.keys(clips)};};
})();
