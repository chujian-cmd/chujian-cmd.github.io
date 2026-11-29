(function(){
'use strict';
window.RunnerVehiclePose=function(model,time,lowDuration){
 var body=model&&model.getObjectByName('sedan-body');if(!body)return;
 var amount=0;if(time>=0){var enter=Math.min(1,time/.055),leave=Math.min(1,Math.max(0,(lowDuration+.03-time)/.03));amount=Math.min(enter,leave);amount=amount*amount*(3-2*amount);}
 var sy=1-.60*amount;body.scale.y=sy;body.position.y=(sy-1)*.5;
};
window.RunnerVehicleHome=function(T,source,world){
 var stage=new T.Group(),camera=new T.PerspectiveCamera(44,1,.1,150),actor=source.clone(true),owned=[],age=0,start=new T.Vector3(),cameraStart=new T.Vector3(),cameraQ=new T.Quaternion(),fromQ=new T.Quaternion(),endQ=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI),local=new T.Vector3(),endPos=new T.Vector3(0,source.position.y,0),enemy=null;
 stage.name='starting-wall';stage.position.set(0,.12,3);world.add(stage);actor.name='home-vehicle';stage.add(actor);
 function box(w,h,d,color,x,y,z){var geo=new T.BoxBufferGeometry(1,1,1),mat=new T.MeshLambertMaterial({color:new T.Color(color).convertSRGBToLinear()}),m=new T.Mesh(geo,mat);m.scale.set(w,h,d);m.position.set(x,y,z);stage.add(m);owned.push(m);return m;}
 box(4.6,.12,5.6,0xeee2c9,0,-.06,.4);
 box(.045,.012,4.8,0xfaf4df,-1.8,.012,.4);box(.045,.012,4.8,0xfaf4df,1.8,.012,.4);
 function update(){actor.position.set(0,source.position.y-.09,.45);actor.rotation.set(0,-.42,0);}
 function resize(w,h){camera.aspect=w/h;camera.position.set(6.5,3.7,12);camera.lookAt(0,1.05,3.45);camera.updateProjectionMatrix();}
 function beginDeparture(chaser){age=0;enemy=chaser;world.updateMatrixWorld(true);actor.getWorldPosition(start);actor.getWorldQuaternion(fromQ);cameraStart.copy(camera.position);cameraQ.copy(camera.quaternion);if(enemy){enemy.visible=true;enemy.position.set(0,0,7);enemy.rotation.y=0;}}
 function departure(dt,endCamera){age+=dt;var t=Math.min(1,age/1.2);t=t*t*(3-2*t);local.copy(start).lerp(endPos,t);stage.worldToLocal(local);actor.position.copy(local);actor.quaternion.copy(fromQ).slerp(endQ,t);camera.position.copy(cameraStart).lerp(endCamera.position,t);camera.quaternion.copy(cameraQ).slerp(endCamera.quaternion,t);camera.fov=44+(endCamera.fov-44)*t;camera.updateProjectionMatrix();return age>=1.2;}
 function setActive(active){stage.visible=active;stage.position.z=3;actor.visible=active;update();resize(innerWidth,innerHeight);}
 function dispose(){stage.remove(actor);owned.forEach(function(m){m.geometry.dispose();m.material.dispose();});world.remove(stage);}
 update();resize(innerWidth,innerHeight);
 return {scene:world,stage:stage,camera:camera,update:update,resize:resize,beginDeparture:beginDeparture,departure:departure,runTime:function(){return 0;},setActive:setActive,advance:function(dz){stage.position.z+=dz;if(stage.position.z>28)stage.visible=false;},dispose:dispose};
};
})();
