(function(){
'use strict';
// Match body width rather than the pup's long ears and tail. Keep uniform scaling.
window.RunnerMountVisual={pup:{scale:1,groundY:.727,seatY:.12},polarbear:{scale:1.14,groundY:.82878,seatY:.35}};
window.MilkfrogMount=function(T,player,rider){
 var isBear=window.MountInventory&&window.MountInventory.appearance&&window.MountInventory.appearance()==='polarbear';
 var visual=window.RunnerMountVisual[isBear?'polarbear':'pup'],mountScale=1.22*visual.scale;
 var isVehicle=rider.userData&&(rider.userData.characterId==='sedan'||rider.userData.characterId==='ice');
 var isWhale=rider.userData&&rider.userData.characterId==='whale',isPlush=rider.userData&&rider.userData.characterId==='teio';
 var plushSeatY=visual.groundY+mountScale*(isBear?.26134:.15414)+.02-(rider.position.y-rider.scale.x*.5);
 var group=new T.Group();group.name=isBear?'polar-bear-mount':'sunny-pup-mount';group.visible=false;player.add(group);
 var disposed=false,ready=false,loading=false,failed=false,dog,mixer,run,blend=0,baseY=rider.position.y,baseZ=rider.position.z,baseScale=rider.scale.x;
 var bones=[];rider.traverse(function(b){if(b.isBone)bones.push({bone:b,name:b.name,q:b.quaternion.clone(),p:b.position.clone()});});
 var exitAge=-1,exitY=0,dropY=0,dropZ=0;
 var slide=0,dogBones=[],dogBody=null,dogBodyY=0,gaitWeight=0,landingAge=1,wasAirborne=false,airAge=0,airWeight=0,airPitch=0,lean=0,lastX=player.position.x;
 var q=new T.Quaternion(),e=new T.Euler();
 var riderQ=new T.Quaternion(),parentQ=new T.Quaternion(),footQ=new T.Quaternion();
 var armDirection=new T.Vector3(),localDirection=new T.Vector3();
 var arms=(isVehicle?[]:['L','R']).map(function(side){var upper=rider.getObjectByName('arm_'+side),lower=rider.getObjectByName('elbow_'+side),hand=rider.getObjectByName('hand_'+side);return {side:side,upper:upper,lower:lower,hand:hand,upperAxis:lower.position.clone().normalize(),lowerAxis:hand.position.clone().normalize()};});
 var feet=(isVehicle?[]:['L','R']).map(function(side){return {bone:rider.getObjectByName('ankle_'+side),yaw:side==='L'?-.65:.65};});
 var pose={pelvis:[0,0,0],head:[0,0,0],spine:[-.14,0,0],chest:[-.10,0,0],neck:[.16,0,0],hip_L:[-.95,0,.72],hip_R:[-.95,0,-.72],knee_L:[1.1,0,-.48],knee_R:[1.1,0,.48],toe_L:[0,0,0],toe_R:[0,0,0],arm_L:[-.25,0,-.12],arm_R:[-.25,0,.12],elbow_L:[-.25,0,0],elbow_R:[-.25,0,0]};
 // Recline across the back while the pelvis stays seated; legs counter-rotate.
 var slidePose={pelvis:[-.65,0,0],spine:[-.90,0,0],chest:[-.20,0,0],neck:[.22,0,0],head:[.04,0,0],hip_L:[-.27,0,.62],hip_R:[-.27,0,-.62],knee_L:[1.1,0,-.4],knee_R:[1.1,0,.4],arm_L:[-.25,0,-.12],arm_R:[-.25,0,.12],elbow_L:[-.25,0,0],elbow_R:[-.25,0,0]};
 var dogPose={head:[.28,0,0],neck:[.12,0,0],tail:[-.15,0,0],front_L_upper:[-1.1,0,0],front_R_upper:[-1.1,0,0],front_L_lower:[2.05,0,0],front_R_lower:[2.05,0,0],front_L_foot:[-.95,0,0],front_R_foot:[-.95,0,0],hind_L_upper:[1.05,0,0],hind_R_upper:[1.05,0,0],hind_L_lower:[-2.0,0,0],hind_R_lower:[-2.0,0,0],hind_L_foot:[.95,0,0],hind_R_foot:[.95,0,0]};
 function load(){
  if(loading||ready)return;loading=true;failed=false;
  new T.GLTFLoader().load(isBear?'assets/polar-bear-mount.glb':'assets/sunny-pup-mount.glb',function(g){
   if(disposed){disposeDog(g.scene);return;}dog=g.scene;dog.scale.setScalar(mountScale);dog.rotation.y=Math.PI;dog.position.set(0,visual.groundY,.15);
   dog.traverse(function(o){if(o.isMesh){o.frustumCulled=false;var old=o.material;o.material=new T.MeshLambertMaterial({map:old.map,color:0xffffff,skinning:!!o.isSkinnedMesh});}});
   dog.traverse(function(b){if(b.isBone)dogBones.push({bone:b,p:b.position.clone(),q:b.quaternion.clone()});});
   dogBody=dog.getObjectByName('body');dogBodyY=dogBody?dogBody.position.y:0;
   group.add(dog);mixer=new T.AnimationMixer(dog);g.animations.forEach(function(c){if(c.name==='Run')run=mixer.clipAction(c);});if(run)run.play();ready=true;loading=false;
  },undefined,function(){loading=false;failed=true;});
 }
 function reset(){exitAge=-1;if(group.parent!==player)player.add(group);group.position.set(0,0,0);group.rotation.set(0,0,0);blend=0;slide=0;gaitWeight=0;landingAge=1;wasAirborne=false;airAge=0;airWeight=0;airPitch=0;lean=0;lastX=player.position.x;group.scale.set(1,1,1);if(dog)dog.position.y=visual.groundY;group.visible=false;rider.position.y=baseY;rider.position.z=baseZ;rider.scale.setScalar(baseScale);}
 function dismount(){
  if(!ready){reset();return;}
  dropY=rider.position.y-baseY;dropZ=rider.position.z-baseZ;
  player.updateMatrixWorld(true);player.parent.attach(group);
  exitAge=0;exitY=group.position.y;group.visible=true;
 }
 function update(dt,active,rolling,airborne,speed,magnet,verticalSpeed){
  if(exitAge>=0){
   exitAge+=dt;
   var fall=Math.min(1,exitAge/.68),ease=fall*fall*(3-2*fall);
   rider.position.y=baseY+dropY*(1-ease)+.52*Math.sin(Math.PI*fall);
   rider.position.z=baseZ+dropZ*(1-ease)+.30*Math.sin(Math.PI*fall);
   dogBones.forEach(function(r){r.bone.position.copy(r.p);r.bone.quaternion.copy(r.q);});
   if(mixer){mixer.timeScale=1.5;mixer.update(dt);}
   var turn=Math.min(1,Math.max(0,(exitAge-.12)/.38));
   group.rotation.y=Math.PI*turn*turn*(3-2*turn);
   group.position.z+=dt*(speed+(turn===1?8:0));
   group.position.y=Math.max(0,exitY-9*Math.pow(Math.max(0,exitAge-.18),2));
   dog.position.y=visual.groundY;
   if(exitAge>1.8)reset();
   return;
  }
  blend+=(Number(active)-blend)*(1-Math.exp(-18*dt));if(!active&&blend<.005){reset();return;}
  group.visible=ready&&blend>.005;if(!ready)return;
  // Pose with joints, never squash either character. Smooth entry and recovery.
  var target=active&&rolling&&!airborne?1:0;
  slide+=Math.max(-dt/.28,Math.min(dt/.22,target-slide));
  var low=slide*slide*(3-2*slide);
  dogBones.forEach(function(r){r.bone.position.copy(r.p);r.bone.quaternion.copy(r.q);});
  if(mixer){mixer.timeScale=Math.min(2,Math.sqrt(speed/12));mixer.update(dt*(1-low));}
  // Keep the gait clock moving underneath a separate, velocity-driven flight pose.
  if(wasAirborne&&!airborne)landingAge=0;else landingAge+=dt;
  airAge=airborne?airAge+dt:0;
  airWeight+=((airborne?1:0)-airWeight)*(1-Math.exp(-16*dt));
  var descent=airborne?Math.max(0,Math.min(1,-(verticalSpeed||0)/8)):0;
  var tuck=(1-Math.exp(-airAge*13))*(1-.8*descent);
  var push=Math.exp(-airAge*19);
  var absorb=landingAge<.32?Math.sin(landingAge/.32*Math.PI):0;
  var pitchTarget=airborne?Math.max(-.12,Math.min(.14,(verticalSpeed||0)*.012)):0;
  airPitch+=(pitchTarget-airPitch)*(1-Math.exp(-10*dt));
  dogBones.forEach(function(r){
   var n=r.bone.name,angle=null;
   if(n.indexOf('front_')===0){
    if(n.endsWith('_upper'))angle=-.62*tuck+.18*push-.2*descent;
    if(n.endsWith('_lower'))angle=1.15*tuck;
    if(n.endsWith('_foot'))angle=-.48*tuck;
   }else if(n.indexOf('hind_')===0){
    if(n.endsWith('_upper'))angle=.72*tuck-.28*push+.16*descent;
    if(n.endsWith('_lower'))angle=-1.25*tuck;
    if(n.endsWith('_foot'))angle=.5*tuck;
   }else if(n==='body')angle=airPitch;
   else if(n==='neck')angle=-airPitch*.5;
   else if(n==='tail')angle=-.2*tuck+.1*descent;
   if(angle!==null){q.setFromEuler(e.set(angle,0,0)).premultiply(r.q);r.bone.quaternion.slerp(q,airWeight);}
   var a=dogPose[r.bone.name];if(a){q.setFromEuler(e.set(a[0],a[1],a[2]));r.bone.quaternion.slerp(q,low);}
   if(r.bone.name==='body')r.bone.position.lerp(r.p,Math.max(low,airWeight));
   if(a&&absorb>0){q.setFromEuler(e.set(a[0]*.35,a[1],a[2]));r.bone.quaternion.slerp(q,absorb*(1-low));}
  });
  // Follow the mount's actual run phase and body lift, not a separate timer.
  var phase=run?run.time/run.getClip().duration*Math.PI*2:0;
  gaitWeight+=((active&&!airborne&&run?1:0)-gaitWeight)*(1-Math.exp(-12*dt));
  var motion=gaitWeight*(1-low),beat=Math.sin(phase*2),lag=Math.sin(phase*2-.65);
  wasAirborne=airborne;
  var landing=-.045*Math.sin(Math.min(1,landingAge/.22)*Math.PI)*Math.exp(-landingAge*5)*(1-low);
  var turn=dt>0?Math.max(-.085,Math.min(.085,-(player.position.x-lastX)/dt*.012)):0;
  lastX=player.position.x;lean+=(turn-lean)*(1-Math.exp(-10*dt));
  var seatLift=dogBody?(dogBody.position.y-dogBodyY)*mountScale:0;
  group.scale.set(1,1,1);dog.position.y=visual.groundY-.24*low-.07*absorb*(1-low);
  rider.position.y=baseY+blend*((isVehicle?.95:isPlush?plushSeatY:visual.seatY)-(isWhale?.365*(baseScale-2.15):0)-.24*low+seatLift+landing-.07*absorb*(1-low));rider.position.z=baseZ+blend*(.42-(isWhale?.25:.40)*low);
  rider.scale.setScalar(baseScale);
  // The seated plush keeps its authored spin/squash, with its floor pivot on the mount back.
  if(isPlush||isVehicle)return;
  bones.forEach(function(r){
   if(r.name==='root'){r.bone.position.lerp(r.p,blend);r.bone.quaternion.slerp(r.q,blend);return;}
   var a=pose[r.name];if(!a||(magnet&&(r.name==='arm_R'||r.name==='elbow_R')))return;
   var c=slidePose[r.name]||a;
   var pitch=0,bank=0;
   if(r.name==='pelvis'){pitch=.022*beat*motion;bank=lean*(1-low)*.4;}
   else if(r.name==='spine'){pitch=.065*lag*motion;bank=lean*(1-low)*.6;}
   else if(r.name==='chest')pitch=.025*lag*motion;
   else if(r.name==='neck')pitch=-.055*lag*motion;
   else if(r.name==='head')pitch=-.025*Math.sin(phase*2-1)*motion;
   else if(r.name.indexOf('arm_')===0)pitch=.06*lag*motion;
   else if(r.name.indexOf('elbow_')===0)pitch=-.075*beat*motion;
   else if(r.name.indexOf('knee_')===0)pitch=.025*beat*motion;
   if(r.name==='pelvis')pitch+=airPitch*.55;
   if(r.name==='spine')pitch+=-.09*airWeight+airPitch*.4+.12*absorb;
   if(r.name==='neck')pitch+=.06*airWeight-.06*absorb;
   if(r.name.indexOf('elbow_')===0)pitch-=.12*airWeight;
   q.setFromEuler(e.set(a[0]+(c[0]-a[0])*low+pitch,a[1]+(c[1]-a[1])*low,a[2]+(c[2]-a[2])*low+bank));r.bone.quaternion.slerp(q,blend);
  });
  // Aim both arm segments in rider space, cancelling the reclined chest rotation.
  // Blend directly from the riding pose to the spread pose; avoid a large shoulder flip.
  player.updateMatrixWorld(true);rider.getWorldQuaternion(riderQ);
  arms.forEach(function(a){
   if(low<=0||(magnet&&a.side==='R'))return;
   armDirection.set(a.side==='L'?.35:-.35,.20,-1).normalize().applyQuaternion(riderQ);
   a.upper.parent.getWorldQuaternion(parentQ);
   localDirection.copy(armDirection).applyQuaternion(parentQ.invert());
   q.setFromUnitVectors(a.upperAxis,localDirection);a.upper.quaternion.slerp(q,low*blend);
   player.updateMatrixWorld(true);
   a.lower.parent.getWorldQuaternion(parentQ);
   localDirection.copy(armDirection).applyQuaternion(parentQ.invert());
   q.setFromUnitVectors(a.lowerAxis,localDirection);a.lower.quaternion.slerp(q,low*blend);
  });
  // Cancel thigh/knee splay at the ankles: feet point forward instead of out.
  player.updateMatrixWorld(true);rider.getWorldQuaternion(riderQ);
  feet.forEach(function(f){if(!f.bone)return;
   f.bone.parent.getWorldQuaternion(parentQ);
   footQ.setFromEuler(e.set(.06,f.yaw,0));q.copy(parentQ).invert().multiply(riderQ).multiply(footQ);
   f.bone.quaternion.slerp(q,blend);
  });
  player.updateMatrixWorld(true);
 }
 function disposeDog(root){var geometries=new Set(),materials=new Set(),textures=new Set();root.traverse(function(o){if(o.geometry)geometries.add(o.geometry);if(o.material){materials.add(o.material);Object.keys(o.material).forEach(function(k){if(o.material[k]&&o.material[k].isTexture)textures.add(o.material[k]);});}if(o.isSkinnedMesh&&o.skeleton)o.skeleton.dispose();});geometries.forEach(function(g){g.dispose();});materials.forEach(function(m){m.dispose();});textures.forEach(function(t){t.dispose();});}
 function dispose(){disposed=true;if(mixer){mixer.stopAllAction();mixer.uncacheRoot(dog);}if(group.parent)group.parent.remove(group);if(dog)disposeDog(dog);}
 return {dispose:dispose,load:load,ready:function(){return ready;},failed:function(){return failed;},update:update,reset:reset,dismount:dismount};
};
})();
