(function(){
'use strict';
var asset=null,iceSceneUniform={value:null},iceSizeUniform={value:null};
// One half-resolution background pass only while an ice model is visible.
window.RunnerIceBindRenderer=function(renderer,T){
 if(renderer.userData&&renderer.userData.iceBound)return;
 renderer.userData=renderer.userData||{};renderer.userData.iceBound=true;
 var render=renderer.render.bind(renderer),target=new T.WebGLRenderTarget(1,1,{depthBuffer:true}),size=new T.Vector2(),viewport=new T.Vector4(),globalViewport=new T.Vector4(),hidden=[];
 target.texture.encoding=T.sRGBEncoding;iceSceneUniform.value=target.texture;iceSizeUniform.value=new T.Vector2(1,1);
 renderer.render=function(scene,camera){
  hidden.length=0;scene.traverse(function(o){if(!o.userData.ice||!o.visible)return;var parent=o.parent;while(parent){if(!parent.visible)return;parent=parent.parent;}hidden.push(o);});
  if(!hidden.length){render(scene,camera);return;}
  var previous=renderer.getRenderTarget(),auto=renderer.autoClear,alpha=renderer.getClearAlpha();renderer.getViewport(globalViewport);if(previous)viewport.copy(previous.viewport);else viewport.copy(globalViewport);
  var pixelRatio=renderer.getPixelRatio(),ratio=previous?1:pixelRatio;if(previous)size.set(previous.width,previous.height);else renderer.getDrawingBufferSize(size);
  var w=Math.max(1,Math.round(size.x*.5)),h=Math.max(1,Math.round(size.y*.5));if(target.width!==w||target.height!==h)target.setSize(w,h);
  iceSizeUniform.value.copy(size);
  try{hidden.forEach(function(o){o.visible=false;});renderer.setRenderTarget(target);renderer.setViewport(viewport.x*ratio*.5/pixelRatio,viewport.y*ratio*.5/pixelRatio,viewport.z*ratio*.5/pixelRatio,viewport.w*ratio*.5/pixelRatio);renderer.autoClear=true;renderer.setClearAlpha(1);renderer.clear();render(scene,camera);}
  finally{hidden.forEach(function(o){o.visible=true;});renderer.setRenderTarget(previous);renderer.setViewport(viewport.x*ratio/pixelRatio,viewport.y*ratio/pixelRatio,viewport.z*ratio/pixelRatio,viewport.w*ratio/pixelRatio);renderer.autoClear=auto;renderer.setClearAlpha(alpha);}
  try{render(scene,camera);}finally{if(previous)renderer.setViewport(globalViewport);}
 };
};
window.RunnerIceCharacter=function(T){
 if(asset)return asset;
 var model=new T.Group(),root=new T.Group();root.name='root';model.add(root);model.userData.ice=true;
 // Round a subdivided cube, retaining a broad flat face on each side.
 var geo=new T.BoxBufferGeometry(1,1,1,8,8,8),p=geo.attributes.position,v=new T.Vector3(),core=new T.Vector3();
 for(var i=0;i<p.count;i++){v.fromBufferAttribute(p,i);core.set(Math.max(-.37,Math.min(.37,v.x)),Math.max(-.37,Math.min(.37,v.y)),Math.max(-.37,Math.min(.37,v.z)));v.sub(core).normalize().multiplyScalar(.13).add(core);p.setXYZ(i,v.x,v.y,v.z);}
 geo.computeVertexNormals();
 // A small shared studio environment gives readable glass highlights in every scene.
 var faces=[];
 for(i=0;i<6;i++){var c=document.createElement('canvas');c.width=c.height=128;var ctx=c.getContext('2d'),g=ctx.createLinearGradient(0,0,128,128);g.addColorStop(0,'#effcff');g.addColorStop(.32,'#90bcd5');g.addColorStop(.52,'#24495f');g.addColorStop(1,'#e9faff');ctx.fillStyle=g;ctx.fillRect(0,0,128,128);ctx.fillStyle='#ffffff';ctx.fillRect(14,5,9,105);ctx.fillRect(35,8,4,75);faces.push(c);}
 var env=new T.CubeTexture(faces);env.encoding=T.sRGBEncoding;env.needsUpdate=true;
 var glass=new T.MeshPhysicalMaterial({color:new T.Color(0x79b9d8).convertSRGBToLinear(),roughness:.018,metalness:0,clearcoat:1,clearcoatRoughness:.04,transparent:true,opacity:.55,depthWrite:false,envMap:env,envMapIntensity:1.25});
 // Clear faces and brighter grazing edges keep the cube crystalline rather than opaque.
 glass.onBeforeCompile=function(shader){
  shader.uniforms.iceScene=iceSceneUniform;shader.uniforms.iceResolution=iceSizeUniform;
  shader.fragmentShader='uniform sampler2D iceScene;uniform vec2 iceResolution;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <dithering_fragment>','float iceRim=pow(1.0-abs(dot(normal,normalize(vViewPosition))),2.0);vec2 iceUV=gl_FragCoord.xy/iceResolution;vec2 iceBend=normal.xy*.028;vec3 iceThrough=texture2D(iceScene,clamp(iceUV+iceBend,vec2(.001),vec2(.999))).rgb*vec3(.86,.96,1.0);gl_FragColor.rgb=mix(iceThrough,gl_FragColor.rgb,.42+.48*iceRim);gl_FragColor.a=.96;\n#include <dithering_fragment>');
 };
 glass.customProgramCacheKey=function(){return 'ice-scene-refraction-v4';};
 var body=new T.Mesh(geo,glass);body.name='ice-body';body.renderOrder=0;root.add(body);
 var heart=new T.Mesh(new T.SphereBufferGeometry(.22,12,8),new T.MeshBasicMaterial({color:0xecfbff,transparent:true,opacity:.06,depthWrite:false}));heart.renderOrder=1;heart.scale.set(.9,1.25,.9);root.add(heart);
 var bubbleGeo=new T.SphereBufferGeometry(1,8,6),bubbleMat=new T.MeshStandardMaterial({color:0xf2fdff,roughness:.12,metalness:.08,transparent:true,opacity:.52,depthWrite:false,envMap:env});
 var bubbles=new T.InstancedMesh(bubbleGeo,bubbleMat,32),dummy=new T.Object3D();
 for(i=0;i<32;i++){var f=function(n){return (Math.sin(n*127.1+31.7)*43758.5453)%1;};var x=Math.abs(f(i+1))-.5,y=Math.abs(f(i+37))-.5,z=Math.abs(f(i+73))-.5,r=.009+Math.abs(f(i+105))*.027;dummy.position.set(x*.83,y*.83,z*.83);dummy.scale.setScalar(r);dummy.updateMatrix();bubbles.setMatrixAt(i,dummy.matrix);}bubbles.renderOrder=1;root.add(bubbles);
 // Beads sit on the outside faces, catching sharp highlights and dark reflection rims.
 var dropMat=new T.MeshPhysicalMaterial({color:new T.Color(0xbde8fa).convertSRGBToLinear(),metalness:0,roughness:.018,clearcoat:1,envMap:env,envMapIntensity:1.6,transparent:true,opacity:.82,depthWrite:false});
 dropMat.onBeforeCompile=function(shader){shader.uniforms.iceScene=iceSceneUniform;shader.uniforms.iceResolution=iceSizeUniform;shader.fragmentShader='uniform sampler2D iceScene;uniform vec2 iceResolution;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <dithering_fragment>','float waterRim=pow(1.0-abs(dot(normal,normalize(vViewPosition))),3.0);vec3 waterScene=texture2D(iceScene,clamp(gl_FragCoord.xy/iceResolution+normal.xy*.012,vec2(.001),vec2(.999))).rgb;gl_FragColor.rgb=mix(waterScene,gl_FragColor.rgb,.22+.6*waterRim);gl_FragColor.a=.38+.50*waterRim;\n#include <dithering_fragment>');};
 dropMat.customProgramCacheKey=function(){return 'ice-water-scene-v3';};
 var drops=new T.InstancedMesh(new T.SphereBufferGeometry(1,16,12),dropMat,90);drops.name='ice-water-drops';drops.renderOrder=3;
 for(i=0;i<90;i++){var face=i%6,axis=Math.floor(face/2),side=face%2?1:-1,u=(Math.abs(Math.sin(i*21.73+4.5)*3743.29)%1-.5)*.76,w=(Math.abs(Math.sin(i*47.19+8.1)*9271.17)%1-.5)*.76,r=.012+(Math.abs(Math.sin(i*17.21+7.7)*1243.11)%1)*.042;
  dummy.position.set(u,w,.488);dummy.scale.set(r,r,r*.42);dummy.quaternion.set(0,0,0,1);
  if(axis===0){dummy.position.set(side*.488,u,w);dummy.rotation.y=Math.PI/2;}else if(axis===1){dummy.position.set(u,side*.488,w);dummy.rotation.x=Math.PI/2;}else dummy.position.z=side*.488;
  dummy.updateMatrix();drops.setMatrixAt(i,dummy.matrix);
 }root.add(drops);
 var lines=new T.BufferGeometry();lines.setAttribute('position',new T.Float32BufferAttribute([-.23,.3,.37,-.10,.18,.38,-.10,.18,.38,-.15,.05,.36,-.10,.18,.38,.02,.12,.34,.25,-.30,-.3,.12,-.13,-.36,.12,-.13,-.36,.18,.02,-.34],3));
 root.add(new T.LineSegments(lines,new T.LineBasicMaterial({color:0xe4fbff,transparent:true,opacity:.38,depthWrite:false})));
 function clip(name,times,poses,heights,scales){var values=[],q=new T.Quaternion();poses.forEach(function(e){q.setFromEuler(new T.Euler(e[0],e[1],e[2]));q.toArray(values,values.length);});var tracks=[new T.QuaternionKeyframeTrack('root.quaternion',times,values)];if(heights){var ys=[];heights.forEach(function(y){ys.push(0,y,0);});tracks.push(new T.VectorKeyframeTrack('root.position',times,ys));}if(scales)tracks.push(new T.VectorKeyframeTrack('root.scale',times,scales));return new T.AnimationClip(name,times[times.length-1],tracks);}
 asset={scene:model,animations:[
 clip('Idle',[0,1.5,3],[[0,-.10,0],[0,.10,0],[0,-.10,0]],[0,.035,0]),
 clip('Run',[0,.18,.36,.54,.72],[[0,0,-.07],[.05,.04,0],[0,0,.07],[-.05,-.04,0],[0,0,-.07]],[.02,.10,.02,.10,.02]),
 clip('Jump',[0,.24,.48,.72],[[0,0,0],[.18,0,-.10],[-.12,0,.10],[0,0,0]],[0,0,0,0]),
 clip('Roll',[0,.06,.56,.65],[[0,0,0],[0,0,0],[0,0,0],[0,0,0]],[0,-.275,-.275,0],[1,1,1,1.06,.45,1.06,1.06,.45,1.06,1,1,1])
 ]};return asset;
};
})();
