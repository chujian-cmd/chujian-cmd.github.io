(function(){
'use strict';
window.MilkfrogHome=function(T,source,world,animations){
 if(source.userData&&(source.userData.characterId==='sedan'||source.userData.characterId==='ice'))return RunnerVehicleHome(T,source,world);
 var isPlush=source.userData&&source.userData.characterId==='teio';
 var isWhale=source.userData&&source.userData.characterId==='whale',writingY=isWhale?1.4:2.22,writingW=2.25,writingH=1.26;
 var scene=new T.Group(),camera=new T.PerspectiveCamera(44,1,.1,150),clock=0;
 scene.name='starting-wall';scene.position.set(-5,.48,3);scene.rotation.y=Math.PI/2;
 if(world)world.add(scene);else{world=new T.Scene();world.add(scene);}
 var mats={};function mat(c){return mats[c]||(mats[c]=new T.MeshLambertMaterial({color:new T.Color(c).convertSRGBToLinear()}));}
 var cube=new T.BoxBufferGeometry(1,1,1);
 function box(w,h,d,c,x,y,z){var m=new T.Mesh(cube,mat(c));m.scale.set(w,h,d);m.position.set(x,y,z);scene.add(m);return m;}
 // A short plaster wall belongs to the existing left sidewalk at the start.
 box(4.1,3.65,.3,0xc4dfca,0,1.825,-1.15);
 box(4.3,.16,.43,0xf7efda,0,3.65,-1.15);
 box(4.1,.68,.34,0xb2cdb9,0,.34,-.94);
 for(var x=-2;x<=2;x+=4){box(.19,3.65,.38,0xb2cdb9,x,1.825,-1.1);}
 // Brush strokes sit directly on a fresh plaster patch of the wall.
 box(writingW+.1,writingH+.2,.035,0xf7efda,.15,writingY,-.965);
 var paper=document.createElement('canvas');paper.width=768;paper.height=512;var ctx=paper.getContext('2d');
 var texture=new T.CanvasTexture(paper);texture.encoding=T.sRGBEncoding;
 var writing=new T.Mesh(new T.PlaneBufferGeometry(writingW,writingH),new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false}));writing.name="home-lettering";writing.position.set(.15,writingY,-.943);scene.add(writing);
 // Two rows, with the same stroke paths driving ink and the brush tip.
 var si=[[[.24,.09],[.08,.4]],[[.19,.3],[.19,.89]],[[.39,.23],[.39,.72],[.59,.58]],[[.51,.11],[.61,.23]],[[.84,.12],[.8,.51],[.68,.74],[.43,.91]],[[.69,.61],[.93,.88]]];
 var long=[[[.1,.35],[.89,.35]],[[.45,.09],[.37,.52],[.12,.89]],[[.53,.34],[.52,.77],[.61,.88],[.88,.86],[.93,.68]],[[.82,.44],[.41,.8]],[[.69,.12],[.79,.22]]];
 var fei=[[[.4,.08],[.4,.91]],[[.6,.08],[.6,.91]],[[.1,.29],[.4,.29]],[[.11,.49],[.4,.49]],[[.06,.7],[.4,.7]],[[.6,.29],[.9,.29]],[[.6,.49],[.89,.49]],[[.6,.7],[.94,.7]]];
 var wa=[[[.09,.26],[.09,.57]],[[.09,.26],[.36,.26],[.36,.57]],[[.09,.57],[.36,.57]],[[.23,.09],[.23,.8]],[[.05,.86],[.38,.77]],[[.32,.68],[.41,.87]],[[.48,.25],[.87,.25]],[[.68,.09],[.68,.43]],[[.44,.44],[.93,.44]],[[.48,.66],[.88,.66]],[[.68,.5],[.68,.88]],[[.43,.89],[.95,.89]]];
 var characterWriting=isPlush?window.BangdreamCalligraphy:source.userData&&source.userData.characterId==='niulai'?window.NiuLaiCalligraphy:isWhale?window.WhaleCalligraphy:source.userData&&source.userData.characterId==='birthday'?window.BirthdayCalligraphy:null;
 var glyphs=characterWriting?characterWriting.glyphs:[si,long,fei,long,si,wa,fei,wa],strokes=[],glyphStarts=[];
 glyphs.forEach(function(g,i){glyphStarts.push(strokes.length);g.forEach(function(points){strokes.push(points.map(function(p){var cell=characterWriting&&characterWriting.layouts[i];return cell?{x:cell.x+p[0]*cell.width,y:cell.y+p[1]*cell.height}:{x:8+(i%4)*190+p[0]*174,y:14+Math.floor(i/4)*250+p[1]*222};}));});});
 var actor=source.clone(true);actor.traverse(function(o){if(o.isSkinnedMesh&&o.skeleton){o.bind(new T.Skeleton(o.skeleton.bones.map(function(b){return actor.getObjectByName(b.name);}),o.skeleton.boneInverses.map(function(m){return m.clone();})),o.bindMatrix);}});actor.name="home-writer";scene.add(actor);actor.rotation.y=0;actor.position.set(0,source.position.y,.25);
 var arm=actor.getObjectByName('arm_R'),elbow=actor.getObjectByName('elbow_R'),hand=actor.getObjectByName('hand_R');
 var palm=new T.Object3D();palm.name='home-brush-grip';palm.position.copy(hand.position).normalize().multiplyScalar(isWhale?.028:.038);hand.add(palm);
 var bones=[];actor.traverse(function(o){if(o.isBone)bones.push({bone:o,q:o.quaternion.clone(),p:o.position.clone()});});
 var brush=new T.Group();brush.name="home-brush";scene.add(brush);var rod=new T.Mesh(new T.CylinderBufferGeometry(.033,.039,.76,8),mat(0x8a542d));rod.position.y=.38;brush.add(rod);
 var band=new T.Mesh(new T.CylinderBufferGeometry(.044,.044,.09,8),mat(0xc7a159));band.position.y=.08;brush.add(band);
 var bristle=new T.Mesh(new T.ConeBufferGeometry(.055,.2,8),mat(0x29382e));bristle.rotation.z=Math.PI;bristle.position.y=-.1;brush.add(bristle);
 // Inkstone, brush rest and a small pot ground the idle scene.
 box(.62,.10,.36,0x426055,-.9,.06,.4);box(.4,.012,.22,0x202f28,-.9,.117,.4);
 var pot=new T.Mesh(new T.CylinderBufferGeometry(.24,.19,.42,10),mat(0xc88958));pot.position.set(1.2,.21,-.1);scene.add(pot);
 for(var i=0;i<5;i++){var leaf=new T.Mesh(new T.SphereBufferGeometry(.16,6,4),mat(i%2?0x779868:0x91ac75));leaf.scale.set(.7,2.5,.8);leaf.position.set(1.2+Math.sin(i*2.3)*.16,.6+Math.cos(i)*.1,-.1+Math.cos(i*2.3)*.12);leaf.rotation.z=Math.sin(i)*.5;scene.add(leaf);}
 var shadow=new T.Mesh(new T.CircleBufferGeometry(.64,20),new T.MeshBasicMaterial({color:0x665e43,transparent:true,opacity:.18,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.set(0,.006,.25);scene.add(shadow);
 var target=new T.Vector3(),handPos=new T.Vector3(),jointPos=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),q=new T.Quaternion(),parentQ=new T.Quaternion(),worldQ=new T.Quaternion(),up=new T.Vector3(0,1,0);
 function solve(goal){for(var it=0;it<7;it++)[elbow,arm].forEach(function(joint){actor.updateMatrixWorld(true);palm.getWorldPosition(handPos);joint.getWorldPosition(jointPos);a.copy(handPos).sub(jointPos).normalize();b.copy(goal).sub(jointPos).normalize();q.setFromUnitVectors(a,b);joint.getWorldQuaternion(worldQ);joint.parent.getWorldQuaternion(parentQ);joint.quaternion.copy(parentQ.invert().multiply(q).multiply(worldQ));});actor.updateMatrixWorld(true);}
 function pointAt(points,t){var lengths=[],total=0;for(var i=1;i<points.length;i++){total+=Math.hypot(points[i].x-points[i-1].x,points[i].y-points[i-1].y);lengths.push(total);}var d=t*total,prev=0;for(var i=0;i<lengths.length;i++){if(d<=lengths[i]||i===lengths.length-1){var f=(d-prev)/(lengths[i]-prev);return {x:points[i].x+(points[i+1].x-points[i].x)*f,y:points[i].y+(points[i+1].y-points[i].y)*f};}prev=lengths[i];}}
 function ease(t){t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);}
 function pose(name,x,y,z){var bone=actor.getObjectByName(name);if(bone)bone.quaternion.multiply(new T.Quaternion().setFromEuler(new T.Euler(x,y,z)));}
 var previous=-1;
 var calligraphy=characterWriting||window.MilkfrogCalligraphy;
 var calligraphyPaths=calligraphy&&calligraphy.paths&&typeof Path2D!=='undefined'?calligraphy.paths.map(function(p){return new Path2D(p);}):null;
 function paintStroke(i,t,width){
  var points=strokes[i];ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);
  for(var step=1;step<=Math.ceil(t*40);step++){var p=pointAt(points,Math.min(t,step/40));ctx.lineTo(p.x,p.y);}ctx.stroke();
 }
 function draw(progress){
  ctx.clearRect(0,0,768,512);ctx.lineCap=ctx.lineJoin='round';ctx.strokeStyle=ctx.fillStyle='#253d30';
  if(calligraphyPaths){
   for(var g=0;g<glyphs.length;g++){
    var first=glyphStarts[g],end=first+glyphs[g].length;if(progress<=first)break;
    if(progress>=end){ctx.fill(calligraphyPaths[g]);continue;}
    // Reveal the calligraphic contours along the same path as the moving brush.
    ctx.save();ctx.clip(calligraphyPaths[g]);
    for(var i=first;i<end&&i<progress;i++)paintStroke(i,Math.min(1,progress-i),38);
    ctx.restore();
   }
  }else for(var i=0;i<strokes.length&&i<progress;i++)paintStroke(i,Math.min(1,progress-i),12);
  if(progress>=strokes.length){ctx.fillStyle='#b85e46';ctx.fillRect(726,472,26,26);ctx.fillStyle='#fff0cc';ctx.font='22px serif';ctx.fillText(isWhale?'鲸':'蛙',728,493);}
  texture.needsUpdate=true;
 }
 function resize(w,h){camera.aspect=w/h;camera.fov=w/h<.75?48:42;scene.updateMatrixWorld(true);camera.position.copy(scene.localToWorld(new T.Vector3(-4.4,3.05,w/h<.75?7.5:6.7)));camera.lookAt(scene.localToWorld(new T.Vector3(-.25,1.65,.1)));camera.updateProjectionMatrix();}
 // Separate the handwriting timeline from foot placement. Each glyph has a
 // planted stance; lateral travel only happens while the brush is off the wall.
 var writingEvents=[],writingLength=0,stanceX=[];
 for(var col=0;col<glyphs.length;col++){var center=characterWriting?characterWriting.layouts[col].centerX:95+(col%4)*190;stanceX.push(.15+(center/768-.5)*writingW-(isWhale?.25:.34));}
 function addWritingEvent(e){e.start=writingLength;writingLength+=e.duration;writingEvents.push(e);}
 function inkPoint(p){return new T.Vector3(.15+(p.x/768-.5)*writingW,writingY+(.5-p.y/512)*writingH,-.94);}
 function carryPoint(x){return new T.Vector3(x+(isWhale?.25:.55),isWhale?1.3:1.05,isWhale?-.43:-.65);}
 for(var gi=0;gi<glyphs.length;gi++){
  var sx=stanceX[gi];
  if(gi>0){var from=stanceX[gi-1],steps=Math.ceil(Math.abs(sx-from)/.57);addWritingEvent({type:'move',from:from,to:sx,steps:steps,duration:steps*.76+.28,ink:glyphStarts[gi],next:strokes[glyphStarts[gi]][0]});}
  for(var si=0;si<glyphs[gi].length;si++){var idx=glyphStarts[gi]+si;addWritingEvent({type:'write',carryNext:si+1===glyphs[gi].length,x:sx,duration:isWhale?.34:.46,ink:idx,points:strokes[idx],next:si+1<glyphs[gi].length?inkPoint(strokes[idx+1][0]):carryPoint(sx)});}
 }
 addWritingEvent({type:'rest',x:stanceX[stanceX.length-1],duration:1.6,ink:strokes.length});
 var resetSteps=Math.ceil(Math.abs(stanceX[stanceX.length-1]-stanceX[0])/.57);
 addWritingEvent({type:'move',from:stanceX[stanceX.length-1],to:stanceX[0],steps:resetSteps,duration:resetSteps*.76+.28,ink:strokes.length,next:strokes[0][0],reset:true});
 var feet=['L','R'].map(function(side){return {hip:actor.getObjectByName('hip_'+side),knee:actor.getObjectByName('knee_'+side),ankle:actor.getObjectByName('ankle_'+side),offset:new T.Vector3(),orientation:new T.Quaternion()};});
 actor.position.set(0,source.position.y,-.26);actor.rotation.set(0,Math.PI-.08,0);world.updateMatrixWorld(true);
 feet.forEach(function(f){f.ankle.getWorldPosition(f.offset);scene.worldToLocal(f.offset);f.ankle.getWorldQuaternion(f.orientation);scene.getWorldQuaternion(parentQ);f.orientation.premultiply(parentQ.invert());f.upper=f.knee.position.length()*source.scale.x;f.lower=f.ankle.position.length()*source.scale.x;});
 function aimBone(joint,current,desired){
  q.setFromUnitVectors(current.normalize(),desired.normalize());joint.getWorldQuaternion(worldQ);joint.parent.getWorldQuaternion(parentQ);joint.quaternion.copy(parentQ.invert().multiply(q).multiply(worldQ));
 }
 function plantFeet(goals){
  // Lower the pelvis only as far as needed to keep both legs within reach.
  scene.updateWorldMatrix(true,true);var lowerBy=0;
  feet.forEach(function(f,i){f.hip.getWorldPosition(jointPos);scene.worldToLocal(jointPos);var horizontal=Math.hypot(jointPos.x-goals[i].x,jointPos.z-goals[i].z),reach=f.upper+f.lower-.006;var vertical=Math.sqrt(Math.max(.015,reach*reach-horizontal*horizontal));lowerBy=Math.max(lowerBy,jointPos.y-goals[i].y-vertical);});
  actor.position.y-=Math.max(0,lowerBy);scene.updateWorldMatrix(true,true);
  feet.forEach(function(f,i){
   var goal=scene.localToWorld(goals[i].clone()),hip=f.hip.getWorldPosition(new T.Vector3()),knee=f.knee.getWorldPosition(new T.Vector3()),ankle=f.ankle.getWorldPosition(new T.Vector3());
   var direction=goal.clone().sub(hip),distance=Math.min(f.upper+f.lower-.0001,direction.length());direction.normalize();
   var pole=new T.Vector3(0,0,1).applyQuaternion(actor.getWorldQuaternion(new T.Quaternion()));pole.addScaledVector(direction,-pole.dot(direction)).normalize();
   var along=(f.upper*f.upper-f.lower*f.lower+distance*distance)/(2*distance),height=Math.sqrt(Math.max(0,f.upper*f.upper-along*along));
   var bend=hip.clone().addScaledVector(direction,along).addScaledVector(pole,height);
   aimBone(f.hip,knee.clone().sub(hip),bend.clone().sub(hip));scene.updateWorldMatrix(true,true);
   f.knee.getWorldPosition(knee);f.ankle.getWorldPosition(ankle);aimBone(f.knee,ankle.sub(knee),goal.clone().sub(knee));scene.updateWorldMatrix(true,true);
   scene.getWorldQuaternion(worldQ);worldQ.multiply(f.orientation);f.ankle.parent.getWorldQuaternion(parentQ);f.ankle.quaternion.copy(parentQ.invert().multiply(worldQ));
  });
 }
 function update(dt){
  if(isPlush){
   clock+=dt;actor.position.set(-.3,source.position.y,-.26);if(plushIdleMixer)plushIdleMixer.update(dt);
   var pc=clock%writingLength,pe=writingEvents[writingEvents.length-1];for(var pi=0;pi<writingEvents.length;pi++)if(pc<writingEvents[pi].start+writingEvents[pi].duration){pe=writingEvents[pi];break;}
   var pp=(pc-pe.start)/pe.duration,ink=pe.ink;
   if(pe.type==='write'){var amount=ease(Math.min(1,pp/.78));ink+=amount;target.copy(inkPoint(pointAt(pe.points,amount)));target.z+=.12*ease((pp-.78)/.22);}
   else if(pe.type==='move'){var prior=strokes[Math.max(0,pe.ink-1)];target.copy(inkPoint(prior[prior.length-1])).lerp(inkPoint(pe.next),ease(pp));target.z+=.20*Math.sin(Math.PI*pp);}
   else target.set(.15+writingW/2+.15,writingY-.18,-.72);
   writing.visible=brush.visible=true;writing.material.opacity=pe.reset?1-ease((pp-.72)/.28):1;
   if(Math.floor(clock*30)!==previous){draw(ink);previous=Math.floor(clock*30);}
   var shaft=new T.Vector3(-.08,.45,.89).normalize();brush.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),shaft);brush.position.copy(target).addScaledVector(shaft,.2);return;
  }
  clock+=dt;var cycle=clock%writingLength,event=writingEvents[writingEvents.length-1];
  for(var ei=0;ei<writingEvents.length;ei++)if(cycle<writingEvents[ei].start+writingEvents[ei].duration){event=writingEvents[ei];break;}
  var phase=(cycle-event.start)/event.duration,progress=event.ink,bodyX=event.x,footX=[event.x,event.x],lift=[0,0],moving=event.type==='move';
  bones.forEach(function(r){r.bone.quaternion.copy(r.q);r.bone.position.copy(r.p);});
  if(moving){
   var stepsTime=Math.min(event.steps,(cycle-event.start)/.76),step=Math.min(event.steps-1,Math.floor(stepsTime)),f=Math.min(1,stepsTime-step),delta=(event.to-event.from)/event.steps,base=event.from+delta*step;
   var leading=delta>0?1:0,trailing=1-leading,first=ease(f*2),second=ease(f*2-1);
   footX[leading]=base+delta*first;footX[trailing]=base+delta*second;
   lift[leading]=.10*Math.sin(Math.PI*first);lift[trailing]=.10*Math.sin(Math.PI*second);
   bodyX=(footX[0]+footX[1])*.5;target.copy(carryPoint(bodyX));
   target.lerp(inkPoint(event.next),ease((cycle-event.start-event.steps*.76)/.28));
  }else if(event.type==='write'){
   var ink=ease(Math.min(1,phase/.7));progress+=ink;target.copy(inkPoint(pointAt(event.points,ink)));
   if(phase>.7){var penLift=ease((phase-.7)/.3);target.lerp(event.next,penLift);target.z+=.10*Math.sin(Math.PI*penLift);}
  }else target.copy(carryPoint(bodyX));
  if(Math.floor(clock*30)!==previous){draw(progress);previous=Math.floor(clock*30);}
  writing.material.opacity=event.reset?1-ease((phase-.72)/.28):1;
  var breath=Math.sin(clock*1.8),reach=target.y-writingY,lean=target.x-bodyX-.35;
  actor.position.set(bodyX,source.position.y+.006*breath,-.26);actor.rotation.set(0,Math.PI-.08,0);
  pose('spine',-.035-.045*reach,.05*lean,-.045*lean);
  pose('chest',-.018+.018*breath,.07*lean,0);
  pose('neck',.025,0,0);pose('head',-.08*reach,.13*lean,event.type==='rest'?.045:0);
  // The free hand counterbalances a reach and settles while taking a step.
  pose('arm_L',-.14-.10*reach+.045*breath,.05*lean,.14+.13*Math.max(0,lean));
  pose('elbow_L',-.36-.16*reach-.07*breath,0,0);
  var goals=feet.map(function(f,i){return new T.Vector3(footX[i]+f.offset.x,f.offset.y+lift[i],f.offset.z);});
  plantFeet(goals);
  var carryBlend=isWhale?0:event.type==='move'?1-ease((cycle-event.start-event.steps*.76)/.28):event.type==='rest'?1:event.carryNext&&phase>.7?ease((phase-.7)/.3):0;
  var gripOffset=new T.Vector3(0,-.10,.40).lerp(new T.Vector3(0,.55,.05),carryBlend);
  var grip=target.clone().add(gripOffset);scene.updateMatrixWorld(true);scene.localToWorld(grip);
  // Turn the fingers across the shaft rather than leaving the palm along it.
  // Re-solve after rotating the wrist because the palm is offset from the joint.
  for(var wristPass=0;wristPass<3;wristPass++){
   solve(grip);palm.getWorldPosition(handPos);
   var tipWorld=scene.localToWorld(target.clone()),shaft=handPos.clone().sub(tipWorld).normalize();
   elbow.getWorldPosition(jointPos);hand.getWorldPosition(handPos);
   var fingers=handPos.clone().sub(jointPos);fingers.addScaledVector(shaft,-fingers.dot(shaft));
   if(fingers.lengthSq()<.0001)fingers.set(1,0,0).addScaledVector(shaft,-shaft.x);
   fingers.normalize();hand.parent.getWorldQuaternion(parentQ);
   fingers.applyQuaternion(parentQ.invert());
   hand.quaternion.setFromUnitVectors(palm.position.clone().normalize(),fingers);
  }
  solve(grip);palm.getWorldPosition(handPos);scene.worldToLocal(handPos);
  a.copy(handPos).sub(target).normalize();brush.quaternion.setFromUnitVectors(up,a);brush.position.copy(target).addScaledVector(a,.2);
  shadow.position.x=actor.position.x;shadow.position.z=actor.position.z;
 }

 // Start animation lives in the same world. Travel finishes at the gameplay
 // actor's exact root position and Run phase before the runner becomes visible.
 var enemy=null,enemyMixer=null,enemyBones=[],enemyStart=new T.Vector3(),enemyNear=new T.Vector3(),departureTime=0,departing=false,departureStart=new T.Vector3(),cameraStart=new T.Vector3(),cameraStartQ=new T.Quaternion(),cameraStartFov=48,departureYaw=0,brushOffset=new T.Vector3();
 function pointEnemy(amount){
  if(!enemy||amount<=0)return;
  enemyBones.forEach(function(r){r.bone.quaternion.slerp(r.q,amount);r.bone.position.lerp(r.p,amount);});
  var ea=enemy.getObjectByName('arm_L'),ee=enemy.getObjectByName('elbow_L'),eh=enemy.getObjectByName('hand_L');
  if(!ea||!ee||!eh)return;
  world.updateMatrixWorld(true);var goal=actor.getWorldPosition(new T.Vector3());goal.y+=.4;
  var savedA=ea.quaternion.clone(),savedE=ee.quaternion.clone();
  for(var it=0;it<6;it++)[ee,ea].forEach(function(joint){world.updateMatrixWorld(true);eh.getWorldPosition(handPos);joint.getWorldPosition(jointPos);a.copy(handPos).sub(jointPos).normalize();b.copy(goal).sub(jointPos).normalize();q.setFromUnitVectors(a,b);joint.getWorldQuaternion(worldQ);joint.parent.getWorldQuaternion(parentQ);joint.quaternion.copy(parentQ.invert().multiply(q).multiply(worldQ));});
  ea.quaternion.slerp(savedA,1-amount);ee.quaternion.slerp(savedE,1-amount);
 }
 var departureQ=new T.Quaternion(),entryCamera=new T.PerspectiveCamera(),entryCameraPos=new T.Vector3(),entryCameraQ=new T.Quaternion(),entryFov=48;
 var scrollWorld=null,departureDuration=1.34,chaseDelay=.5,entryStartFov=48;
 var reactionStart=1.32,escapeStart=2.08,noticePose=null,noticePosition=new T.Vector3(),noticeFeet=[],noticeYaw=0;
 var brushGrip=new T.Vector3(),brushGripQ=new T.Quaternion();
 function smoother(t){t=Math.max(0,Math.min(1,t));return t*t*t*(t*(t*6-15)+10);}
 function rememberBrushGrip(){
  world.updateMatrixWorld(true);brush.getWorldPosition(brushGrip);hand.worldToLocal(brushGrip);
  hand.getWorldQuaternion(brushGripQ).invert();brush.getWorldQuaternion(q);brushGripQ.multiply(q);
 }
 function followBrushGrip(){
  world.updateMatrixWorld(true);handPos.copy(brushGrip);hand.localToWorld(handPos);scene.worldToLocal(handPos);brush.position.copy(handPos);
  hand.getWorldQuaternion(worldQ);worldQ.multiply(brushGripQ);scene.getWorldQuaternion(parentQ);brush.quaternion.copy(parentQ.invert().multiply(worldQ));
 }
 function lookBack(){
  if(!noticePose){
   noticePose=bones.map(function(r){return {q:r.bone.quaternion.clone(),p:r.bone.position.clone()};});
   noticePosition.copy(actor.position);noticeYaw=actor.rotation.y;
   noticeFeet=feet.map(function(f){var p=f.ankle.getWorldPosition(new T.Vector3());return scene.worldToLocal(p);});
   rememberBrushGrip();
  }
  bones.forEach(function(r,i){r.bone.quaternion.copy(noticePose[i].q);r.bone.position.copy(noticePose[i].p);});
  actor.position.copy(noticePosition);actor.rotation.set(0,noticeYaw,0);
  var headTurn=smoother((departureTime-reactionStart)/.58),shoulders=smoother((departureTime-reactionStart-.10)/.60);
  // +Y is this rig's left: the head leads, then the shoulders and planted hips follow.
  actor.rotation.y+=.26*shoulders;
  pose('spine',.025*shoulders,.12*shoulders,0);pose('chest',.035*shoulders,.48*shoulders,0);
  pose('neck',-.035*headTurn,.38*headTurn,0);pose('head',-.04*headTurn,.95*headTurn,-.025*headTurn);
  pose('arm_R',-.12*shoulders,0,.10*shoulders);pose('elbow_R',.15*shoulders,0,0);
  pose('arm_L',.10*shoulders,0,-.06*shoulders);pose('elbow_L',-.14*shoulders,0,0);
  var settle=smoother((departureTime-reactionStart)/.20);
  plantFeet(noticeFeet.map(function(p,i){return new T.Vector3(p.x,p.y+(feet[i].offset.y-p.y)*settle,p.z);}));followBrushGrip();
 }
 var runMixer=new T.AnimationMixer(actor),runAction=null,departurePose=[],plushIdleMixer=null;
 if(isPlush){plushIdleMixer=new T.AnimationMixer(actor);var plushIdle=(animations||[]).find(function(c){return c.name==='Idle';});if(plushIdle)plushIdleMixer.clipAction(plushIdle).play();}
 (animations||[]).forEach(function(clip){if(clip.name==='Run')runAction=runMixer.clipAction(clip);});
 function beginDeparture(chaser,chaserMixer,onScroll){
  scrollWorld=onScroll||null;
  noticePose=null;noticeFeet=[];
  enemy=chaser||null;enemyMixer=chaserMixer||null;enemyBones=[];
  if(enemy){
   if(!enemy.userData.restBones){enemy.userData.restBones=[];enemy.traverse(function(b){if(b.isBone)enemy.userData.restBones.push({name:b.name,q:b.quaternion.clone(),p:b.position.clone()});});}
   enemy.userData.restBones.forEach(function(r){var bone=enemy.getObjectByName(r.name);if(bone){bone.position.copy(r.p);bone.quaternion.copy(r.q);enemyBones.push({bone:bone,p:r.p,q:r.q});}});
  }
  departureTime=0;departing=true;departureYaw=actor.rotation.y;actor.updateMatrixWorld(true);hand.getWorldPosition(handPos);scene.worldToLocal(handPos);brushOffset.copy(brush.position).sub(handPos);world.updateMatrixWorld(true);actor.getWorldPosition(departureStart);departureStart.y-=source.position.y;
  cameraStart.copy(camera.position);cameraStartQ.copy(camera.quaternion);cameraStartFov=camera.fov;entryStartFov=camera.fov;
  entryCameraPos.copy(camera.position);entryCameraQ.copy(camera.quaternion);
  actor.getWorldQuaternion(departureQ);
  entryCamera.position.set(camera.aspect<.75?5.6:4.6,4.5,11.6);entryCamera.lookAt(-2.1,1.5,4.8);entryFov=camera.aspect<.75?50:44;
  departurePose=bones.map(function(r){return {q:r.bone.quaternion.clone(),p:r.bone.position.clone()};});
  if(runAction)runAction.reset().play();
  if(enemy){enemyStart.set(1.8,0,11.6);enemyNear.set(1,0,6.9);enemy.position.copy(enemyStart);enemy.visible=true;}
 }
 function departure(dt,endCamera){
  var previousDeparture=departureTime;departureTime+=dt;
  var arrival=1.05,elapsed=departureTime-escapeStart;
  if(enemyMixer)enemyMixer.update(departureTime<arrival||elapsed>chaseDelay?dt:0);
  if(elapsed<0){
   if(!noticePose)update(Math.max(0,Math.min(departureTime,reactionStart)-Math.min(previousDeparture,reactionStart)));
   if(departureTime>=reactionStart)lookBack();
   var widen=smoother(departureTime/1.3);
   camera.position.copy(entryCameraPos).lerp(entryCamera.position,widen);camera.quaternion.copy(entryCameraQ).slerp(entryCamera.quaternion,widen);camera.fov=entryStartFov+(entryFov-entryStartFov)*widen;camera.updateProjectionMatrix();
   cameraStart.copy(camera.position);cameraStartQ.copy(camera.quaternion);cameraStartFov=camera.fov;
   departureYaw=actor.rotation.y;world.updateMatrixWorld(true);actor.getWorldQuaternion(departureQ);actor.getWorldPosition(departureStart);departureStart.y-=source.position.y;departurePose=bones.map(function(r){return {q:r.bone.quaternion.clone(),p:r.bone.position.clone()};});
   if(enemy){var approach=ease(departureTime/arrival);enemy.position.copy(enemyStart).lerp(enemyNear,approach);enemy.rotation.y=Math.atan2(-(enemyNear.x-enemyStart.x),-(enemyNear.z-enemyStart.z));
    var faceWriter=Math.atan2(-(departureStart.x-enemyNear.x),-(departureStart.z-enemyNear.z));enemy.rotation.y+=(faceWriter-enemy.rotation.y)*ease((departureTime-arrival)/.22);
    pointEnemy(ease((departureTime-arrival)/.25));}
   return false;
  }
  var turn=smoother(elapsed/.36),runBlend=smoother((elapsed-.04)/.30);
  var travel=Math.max(0,Math.min(1,(elapsed-.10)/(departureDuration-.10)));
  // Accelerate out of the planted foot instead of translating at full speed.
  var t=ease(travel);
  if(scrollWorld)scrollWorld(12*dt*ease((elapsed-.72)/(departureDuration-.72)));
  if(runAction){bones.forEach(function(r){r.bone.quaternion.copy(r.q);r.bone.position.copy(r.p);});runMixer.update(dt*(1+.3*Math.sin(Math.PI*Math.min(1,elapsed/departureDuration))));bones.forEach(function(r,i){r.bone.quaternion.slerp(departurePose[i].q,1-runBlend);r.bone.position.lerp(departurePose[i].p,1-runBlend);});}
  var anticipation=Math.sin(Math.PI*ease(elapsed/.28))*(1-runBlend);
  pose('spine',-.13*anticipation, .18*anticipation, -.08*anticipation);
  pose('chest',0,.22*anticipation,0);pose('head',0,.28*anticipation,0);
  pose('elbow_R',-.32*anticipation,0,0);
  pose('knee_L',.16*anticipation,0,0);pose('knee_R',.10*anticipation,0,0);
  brush.visible=!isPlush&&elapsed<.16;
  var u=1-t,start=departureStart;
  var x=u*u*u*start.x+3*u*u*t*(start.x+2.6)+3*u*t*t*0;
  var z=u*u*u*start.z+3*u*u*t*(start.z+.3)+3*u*t*t*2.4;
  var dx=3*u*u*2.6+6*u*t*(-start.x-2.6);
  var dz=3*u*u*.3+6*u*t*(2.4-start.z-.3)-3*t*t*2.4;
  var drop=Math.max(0,Math.min(1,(x+4.35)/1.1));drop=drop*drop*(3-2*drop);
  var ground=start.y*(1-drop),position=new T.Vector3(x,ground+source.position.y,z);
  scene.worldToLocal(position);actor.position.copy(position);
  // Work in world quaternions: the clone's Euler representation can reverse yaw.
  var facing=new T.Quaternion().setFromAxisAngle(up,Math.atan2(dx,dz));
  worldQ.copy(departureQ).slerp(facing,turn);scene.getWorldQuaternion(parentQ);
  actor.quaternion.copy(parentQ.invert().multiply(worldQ));
  var groundPoint=scene.worldToLocal(new T.Vector3(x,ground+.006,z));shadow.position.copy(groundPoint);
  if(brush.visible)followBrushGrip();
  // Orbit around the moving runner, keeping it framed while looking farther down the track.
  var follow=smoother((elapsed-.06)/(departureDuration-.06));
  var offsetX=cameraStart.x-start.x,offsetZ=cameraStart.z-start.z;
  var angle=Math.atan2(offsetX,offsetZ)*(1-follow);
  var radius=Math.hypot(offsetX,offsetZ)+(endCamera.position.z-Math.hypot(offsetX,offsetZ))*follow;
  camera.position.set(x+Math.sin(angle)*radius,cameraStart.y+(endCamera.position.y-cameraStart.y)*follow,z+Math.cos(angle)*radius);
  camera.lookAt(x,1.5+.1*follow,z-5*follow);
  // Ease out of the two-character shot before fully following the runner.
  var trackedQ=camera.quaternion.clone();camera.quaternion.copy(cameraStartQ).slerp(trackedQ,smoother(elapsed/.38));
  camera.fov=cameraStartFov+(endCamera.fov-cameraStartFov)*follow;camera.updateProjectionMatrix();
  if(enemy){
   var chase=ease((elapsed-chaseDelay)/(departureDuration-chaseDelay));
   enemy.position.copy(enemyNear).lerp(new T.Vector3(0,0,5.2),chase);
   var faceWriter=Math.atan2(-(start.x-enemyNear.x),-(start.z-enemyNear.z));
   enemy.rotation.y=faceWriter*(1-smoother((elapsed-chaseDelay)/.48));
   pointEnemy(1-ease((elapsed-chaseDelay)/.22));
  }
  return elapsed>=departureDuration;
 }
 resize(innerWidth,innerHeight);update(0);
 function dispose(){
  if(plushIdleMixer){plushIdleMixer.stopAllAction();plushIdleMixer.uncacheRoot(actor);}
  runMixer.stopAllAction();runMixer.uncacheRoot(actor);scene.remove(actor);
  actor.traverse(function(o){if(o.isSkinnedMesh&&o.skeleton)o.skeleton.dispose();});
  var geometries=new Set(),materials=new Set();scene.traverse(function(o){if(o.geometry)geometries.add(o.geometry);if(o.material)materials.add(o.material);});
  geometries.forEach(function(g){g.dispose();});materials.forEach(function(m){m.dispose();});texture.dispose();world.remove(scene);
 }
 return {scene:world,stage:scene,dispose:dispose,camera:camera,update:update,resize:resize,beginDeparture:beginDeparture,departure:departure,runTime:function(){return runAction?runAction.time:0;},setActive:function(active){departing=false;if(runAction)runAction.stop();scene.visible=true;if(active)scene.position.z=3;actor.visible=shadow.visible=active;brush.visible=active;resize(innerWidth,innerHeight);},advance:function(dz){scene.position.z+=dz;if(scene.position.z>28)scene.visible=false;}};
};
})();
