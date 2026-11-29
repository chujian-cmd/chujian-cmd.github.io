(function(){
'use strict';
// Shares the game's renderer; only the selected model is alive in this scene.
window.RunnerCharacterPreview=function(T,renderer,cloneModel,releaseModel){
 var scene=new T.Scene(),camera=new T.PerspectiveCamera(32,.8,.01,10),model=null,mixer=null,current=null,age=0,bones=[],shadow=null;
 var fill=new T.HemisphereLight(0xffffff,0x899889,1.4);scene.add(fill);
 var light=new T.DirectionalLight(0xffffff,.8);light.position.set(2,3,4);scene.add(light);
 camera.position.set(.24,.18,2.6);camera.lookAt(0,.12,0);
 var q=new T.Quaternion(),e=new T.Euler(),viewport=new T.Vector4(),clearColor=new T.Color(),size=new T.Vector2();
 function clear(){if(shadow){scene.remove(shadow);shadow.geometry.dispose();shadow.material.dispose();shadow=null;}if(mixer){mixer.stopAllAction();mixer.uncacheRoot(model);}if(model)releaseModel(model);model=mixer=current=null;bones=[];age=0;}
 function select(id,gltf){if(current===id)return;clear();current=id;var isMount=id.indexOf('mount-')===0;fill.intensity=id==='ice'?.65:isMount?.75:1.4;light.intensity=id==='ice'?.65:isMount?.65:.8;if(isMount){camera.position.set(2.79307,.43759,2.79307);camera.lookAt(0,-.08,0);}else{camera.position.set(.24,.18,2.6);camera.lookAt(0,.12,0);}if(id==='pursuer-bigdog'){camera.position.set(2.25,.65,2.5);camera.lookAt(0,0,0);}if(id==='ice'){camera.position.set(1.8,1.05,2.4);camera.lookAt(0,0,0);}if(id==='sedan'){camera.position.set(1.9,.8,2.3);camera.lookAt(0,-.18,0);}model=cloneModel(gltf.scene);if(id==='ice')model.scale.setScalar(.8);if(isMount){var mountId=id.slice(6),visual=window.RunnerMountVisual&&window.RunnerMountVisual[mountId];if(visual){model.scale.setScalar(visual.scale);model.position.y=(visual.groundY-.727)/1.22;}}scene.add(model);
 shadow=new T.Mesh(new T.PlaneGeometry(isMount?1.2:.84,isMount?1.9:.52),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{},vertexShader:'varying vec2 uvShadow;void main(){uvShadow=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'varying vec2 uvShadow;void main(){float r=length((uvShadow-.5)*2.0);float a=(1.0-smoothstep(.05,1.0,r))*.18;gl_FragColor=vec4(.32,.40,.29,a);}'}));shadow.rotation.x=-Math.PI/2;shadow.position.set(0,isMount?-.61:-.535,0);scene.add(shadow);
 mixer=new T.AnimationMixer(model);var idle=gltf.animations.find(function(c){return c.name==='Idle';});if(idle)mixer.clipAction(idle).play();['head','chest','arm_L','arm_R'].forEach(function(name){var b=model.getObjectByName(name);if(b)bones.push({bone:b,q:b.quaternion.clone(),name:name});});}
 function render(dt,rect){
  if(!model||!rect.width||!rect.height)return;
  // DOM rectangles are page coordinates; WebGL viewports are local to the game canvas.
  var surface=renderer.domElement.getBoundingClientRect();
  if(!surface.width||!surface.height)return;
  renderer.getSize(size);
  var sx=size.x/surface.width,sy=size.y/surface.height;
  var x=(rect.left-surface.left)*sx,y=(surface.bottom-rect.bottom)*sy;
  var width=rect.width*sx,height=rect.height*sy;
  age+=dt;bones.forEach(function(r){r.bone.quaternion.copy(r.q);});mixer.update(dt);
  // Slow breathing and a small curious glance; no bouncing or full-body spinning.
  bones.forEach(function(r){var x=0,y=0,z=0;
   if(r.name==='head'){y=.085*Math.sin(age*.62);x=.025*Math.sin(age*.9);}
   if(r.name==='chest')x=.018*Math.sin(age*1.65);
   if(r.name==='arm_L')z=.028*Math.sin(age*1.65+.4);
   if(r.name==='arm_R')z=-.028*Math.sin(age*1.65+.4);
   q.setFromEuler(e.set(x,y,z));r.bone.quaternion.multiply(q);
  });
  renderer.getViewport(viewport);renderer.getClearColor(clearColor);var alpha=renderer.getClearAlpha(),auto=renderer.autoClear;
  try{renderer.setClearColor(0xe6eddd,1);renderer.clear();renderer.autoClear=false;
   renderer.setViewport(x,y,width,height);
   camera.aspect=width/height;camera.updateProjectionMatrix();renderer.render(scene,camera);
  }finally{renderer.setViewport(viewport);renderer.setClearColor(clearColor,alpha);renderer.autoClear=auto;}
 }
 // Cards use this same scene, material and light rig rather than a separately lit export.
 function portrait(id,gltf){
  if(typeof renderer.readRenderTargetPixels!=='function')return null;
  select(id,gltf);mixer.update(0);model.updateMatrixWorld(true);
  var width=256,height=320,target=new T.WebGLRenderTarget(width,height),previous=renderer.getRenderTarget(),color=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha(),aspect=camera.aspect;
  target.texture.encoding=T.sRGBEncoding;
  try{camera.aspect=width/height;camera.updateProjectionMatrix();renderer.setRenderTarget(target);renderer.setClearColor(0xe6eddd,0);renderer.clear();renderer.render(scene,camera);
   var bytes=new Uint8Array(width*height*4);renderer.readRenderTargetPixels(target,0,0,width,height,bytes);
   var canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;var ctx=canvas.getContext('2d'),pixels=ctx.createImageData(width,height);
   for(var y=0;y<height;y++)pixels.data.set(bytes.subarray((height-y-1)*width*4,(height-y)*width*4),y*width*4);
   ctx.putImageData(pixels,0,0);return canvas.toDataURL('image/png');
  }finally{renderer.setRenderTarget(previous);renderer.setClearColor(color,alpha);camera.aspect=aspect;camera.updateProjectionMatrix();target.dispose();}
 }
 return {select:select,render:render,clear:clear,portrait:portrait};
};
})();
