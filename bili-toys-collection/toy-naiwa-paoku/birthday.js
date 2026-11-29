(function(){
 'use strict';
 // Cosmetic parts share the frog's existing rig; the original model is never modified.
 window.RunnerBirthdayFrog=function(T,model){
  var head=model.getObjectByName('head'),chest=model.getObjectByName('chest'),pelvis=model.getObjectByName('pelvis'),body;
  model.traverse(function(o){if(o.isSkinnedMesh&&!body)body=o;});
  if(!body||!head||!chest||!pelvis)throw Error('Birthday frog requires the frog rig');
  model.updateMatrixWorld(true);
  function paint(w,h,draw){var c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));var t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.generateMipmaps=false;t.minFilter=T.LinearFilter;return t;}
  function star(c,x,y,r,color){c.fillStyle=color;c.beginPath();for(var i=0;i<10;i++){var a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.45:r;c[i?'lineTo':'moveTo'](x+Math.cos(a)*rr,y+Math.sin(a)*rr);}c.closePath();c.fill();}
  var hatTexture=paint(256,256,function(c){var colors=['#ed91aa','#90cbd8','#f5d28a','#ed91aa','#90cbd8'];colors.forEach(function(color,i){c.fillStyle=color;c.fillRect(0,i*52,256,53);});star(c,60,48,15,'#fff8e7');star(c,165,125,17,'#fff8e7');star(c,86,208,15,'#fff8e7');});
  var ribbonTexture=paint(1024,160,function(c){c.fillStyle='#fff5df';c.fillRect(0,0,1024,160);c.fillStyle='#ed8da4';c.fillRect(0,0,1024,12);c.fillRect(0,148,1024,12);star(c,53,80,27,'#f4bf58');star(c,972,80,27,'#f4bf58');var text='Happy Birthday',colors=['#e97887','#80b9cd','#edbd66','#82b69b'];c.font='bold 78px sans-serif';c.textAlign='center';c.textBaseline='middle';var widths=text.split('').map(function(s){return c.measureText(s).width;}),total=widths.reduce(function(a,b){return a+b;},0),x=(1024-total)/2;for(var i=0;i<text.length;i++){c.fillStyle=colors[i%colors.length];c.fillText(text[i],x+widths[i]/2,86);x+=widths[i];}});
  var pink=new T.MeshLambertMaterial({color:0xec879d}),cream=new T.MeshLambertMaterial({color:0xfff3da});
  function merge(parts,material,name){var positions=[],normals=[];parts.forEach(function(p){var g=p.geometry.index?p.geometry.toNonIndexed():p.geometry.clone();g.applyMatrix4(p.matrix);Array.prototype.push.apply(positions,Array.from(g.attributes.position.array));Array.prototype.push.apply(normals,Array.from(g.attributes.normal.array));g.dispose();p.geometry.dispose();});var geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));var mesh=new T.Mesh(geo,material);mesh.name=name;return mesh;}
  function sphere(x,y,z,sx,sy,sz){var m=new T.Mesh(new T.SphereGeometry(1,8,6));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.updateMatrix();return m;}
  var hat=new T.Group();hat.name='birthday-hat';hat.position.set(0,.145,0);hat.rotation.z=-.045;head.add(hat);
  var cone=new T.Mesh(new T.ConeGeometry(.12,.27,12),new T.MeshLambertMaterial({map:hatTexture,color:0xffffff}));cone.position.y=.135;hat.add(cone);
  var brim=new T.Mesh(new T.TorusGeometry(.12,.009,4,12),cream);brim.rotation.x=Math.PI/2;hat.add(brim);
  hat.add(merge([sphere(0,.305,0,.036,.036,.036),sphere(-.018,.305,.012,.022,.024,.022),sphere(.018,.307,-.012,.022,.024,.022)],pink,'birthday-pompom'));
  // Shaped ribbon loops: a narrow gathered center, broad rounded ends and soft folds.
  function bowLoop(sign){
   var p=[],ids=[],cols=8,rows=8,stride=rows+1,layer=(cols+1)*stride;
   for(var back=0;back<2;back++)for(var i=0;i<=cols;i++)for(var j=0;j<=rows;j++){
    var t=i/cols,v=j/rows*2-1,width=.010+.031*Math.sin(t*Math.PI/2),x=.012+t*.068+.006*t*(1-v*v),y=v*width;
    var crease=.004*Math.exp(-Math.pow((Math.abs(v)-.38)/.14,2))*(1-t);
    var z=back?-.007:.006+.012*Math.sin(Math.PI*t)*Math.max(0,1-v*v)+.005*(1-v*v)-crease;
    p.push(sign*x,y,z);
   }
   function quad(a,b,c,d){if(sign>0)ids.push(a,b,c,b,d,c);else ids.push(a,c,b,b,c,d);}
   for(var i=0;i<cols;i++)for(var j=0;j<rows;j++){var a=i*stride+j;quad(a,a+stride,a+1,a+stride+1);quad(a+layer,a+layer+1,a+stride+layer,a+stride+layer+1);}
   for(var i=0;i<cols;i++){var a=i*stride;quad(a,a+layer,a+stride,a+stride+layer);a+=rows;quad(a,a+stride,a+layer,a+stride+layer);}
   for(var j=0;j<rows;j++){quad(j,j+1,j+layer,j+1+layer);var a=cols*stride+j;quad(a,a+layer,a+1,a+1+layer);}
   var g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ids);g.computeVertexNormals();var m=new T.Mesh(g);m.updateMatrix();return m;
  }
  var knotShape=new T.Shape(),kw=.015,kh=.018,kr=.005;
  knotShape.moveTo(-kw+kr,-kh);knotShape.lineTo(kw-kr,-kh);knotShape.quadraticCurveTo(kw,-kh,kw,-kh+kr);knotShape.lineTo(kw,kh-kr);knotShape.quadraticCurveTo(kw,kh,kw-kr,kh);knotShape.lineTo(-kw+kr,kh);knotShape.quadraticCurveTo(-kw,kh,-kw,kh-kr);knotShape.lineTo(-kw,-kh+kr);knotShape.quadraticCurveTo(-kw,-kh,-kw+kr,-kh);
  var knot=new T.Mesh(new T.ExtrudeGeometry(knotShape,{depth:.018,steps:1,curveSegments:3,bevelEnabled:true,bevelThickness:.003,bevelSize:.003,bevelSegments:2}));knot.position.z=.005;knot.updateMatrix();
  var tie=merge([bowLoop(-1),bowLoop(1),knot],new T.MeshLambertMaterial({color:0xe66e8d}),'birthday-bowtie');tie.position.set(0,.085,.165);chest.add(tie);
  // Fit the sash to the torso; decorations must never inherit arm/hand weights.
  var geo=body.geometry,pos=geo.attributes.position,joints=geo.attributes.skinIndex,weights=geo.attributes.skinWeight;
  var torsoNames={pelvis:true,spine:true,chest:true};
  function torsoJoint(joint){var bone=body.skeleton.bones[joint];while(bone&&!torsoNames[bone.name])bone=bone.parent;return Math.max(0,body.skeleton.bones.indexOf(bone||pelvis));}
  function torsoVertex(v){var amount=0;for(var j=0;j<4;j++)if(torsoNames[body.skeleton.bones[joints.array[v*4+j]].name])amount+=weights.array[v*4+j];return amount>=.5;}
  function torsoHit(){var hits=ray.intersectObject(body,false);for(var h=0;h<hits.length;h++){var f=hits[h].face;if([f.a,f.b,f.c].filter(torsoVertex).length>=2)return hits[h];}return null;}
  var ray=new T.Raycaster(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),bary=new T.Vector3();
  var positions=[],uv=[],skinIndex=[],skinWeight=[],indices=[],steps=14;
  for(var i=0;i<=steps;i++)for(var side=0;side<2;side++){
   var u=i/steps,offset=(side-.5)*.09,x=-.205+u*.435+offset*.6,y=.245-u*.35+offset*.8;
   ray.set(new T.Vector3(x,y,2),new T.Vector3(0,0,-1));var hit=torsoHit(),point;
   var mix={};
   if(hit){point=body.worldToLocal(hit.point.clone());a.fromBufferAttribute(pos,hit.face.a);b.fromBufferAttribute(pos,hit.face.b);c.fromBufferAttribute(pos,hit.face.c);T.Triangle.getBarycoord(point,a,b,c,bary);[hit.face.a,hit.face.b,hit.face.c].forEach(function(v,k){var factor=bary.getComponent(k);for(var j=0;j<4;j++){var joint=torsoJoint(joints.array[v*4+j]);mix[joint]=(mix[joint]||0)+weights.array[v*4+j]*factor;}});}
   else{var best=Infinity,nearest=0;for(var v=0;v<pos.count;v++){var dx=pos.getX(v)-x,dy=pos.getY(v)-y,score=dx*dx+dy*dy;if(pos.getZ(v)>=0&&torsoVertex(v)&&score<best){best=score;nearest=v;}}point=new T.Vector3(x,y,pos.getZ(nearest));for(var j=0;j<4;j++){var joint=torsoJoint(joints.array[nearest*4+j]);mix[joint]=(mix[joint]||0)+weights.array[nearest*4+j];}}
   point.z+=.009;positions.push(point.x,point.y,point.z);uv.push(u,side);
   var strongest=Object.keys(mix).map(function(k){return {joint:Number(k),weight:Math.max(0,mix[k])};}).sort(function(a,b){return b.weight-a.weight;}).slice(0,4),sum=strongest.reduce(function(n,v){return n+v.weight;},0)||1;
   for(var j=0;j<4;j++){skinIndex.push(strongest[j]?strongest[j].joint:0);skinWeight.push(strongest[j]?strongest[j].weight/sum:0);}
  }
  for(var i=0;i<steps;i++){var n=i*2;indices.push(n,n+2,n+1,n+1,n+2,n+3);}
  // Continue from the front edges around both flanks and across the back.
  // Reuse the same atlas and skinned mesh; the reverse is plain cream with pink edging.
  var backStart=positions.length/3,backSteps=24;
  for(var i=0;i<=backSteps;i++)for(var side=0;side<2;side++){
   var u=i/backSteps,start=side,end=steps*2+side;
   if(i===0||i===backSteps){var v=i===0?start:end;positions.push(positions[v*3],positions[v*3+1],positions[v*3+2]);uv.push(.005,side);for(var j=0;j<4;j++){skinIndex.push(skinIndex[v*4+j]);skinWeight.push(skinWeight[v*4+j]);}continue;}
   var angleStart=Math.atan2(positions[start*3],positions[start*3+2]),angleEnd=Math.atan2(positions[end*3],positions[end*3+2])-Math.PI*2;
   var angle=angleStart+(angleEnd-angleStart)*u,y=positions[start*3+1]+(positions[end*3+1]-positions[start*3+1])*u,dx=Math.sin(angle),dz=Math.cos(angle);
   ray.set(new T.Vector3(dx*2,y,dz*2),new T.Vector3(-dx,0,-dz));var hit=torsoHit();
   var point,mix={};
   if(hit){
    point=body.worldToLocal(hit.point.clone());a.fromBufferAttribute(pos,hit.face.a);b.fromBufferAttribute(pos,hit.face.b);c.fromBufferAttribute(pos,hit.face.c);T.Triangle.getBarycoord(point,a,b,c,bary);
    [hit.face.a,hit.face.b,hit.face.c].forEach(function(v,k){var factor=bary.getComponent(k);for(var j=0;j<4;j++){var joint=torsoJoint(joints.array[v*4+j]);mix[joint]=(mix[joint]||0)+weights.array[v*4+j]*factor;}});
   }else{
    // At the arm/body seam the ray may only meet arm-weighted faces; fit the torso profile instead.
    var best=Infinity,nearest=0;
    for(var v=0;v<pos.count;v++){if(!torsoVertex(v))continue;var vx=pos.getX(v),vz=pos.getZ(v),along=vx*dx+vz*dz;if(along<=0)continue;var across=vx*dz-vz*dx,dy=pos.getY(v)-y,score=dy*dy+across*across;if(score<best){best=score;nearest=v;}}
    var radius=Math.hypot(pos.getX(nearest),pos.getZ(nearest));point=new T.Vector3(dx*radius,y,dz*radius);
    for(var j=0;j<4;j++){var joint=torsoJoint(joints.array[nearest*4+j]);mix[joint]=(mix[joint]||0)+weights.array[nearest*4+j];}
   }
   point.x+=dx*.009;point.z+=dz*.009;positions.push(point.x,point.y,point.z);uv.push(.005,side);
   var strongest=Object.keys(mix).map(function(k){return {joint:Number(k),weight:Math.max(0,mix[k])};}).sort(function(a,b){return b.weight-a.weight;}).slice(0,4),sum=strongest.reduce(function(n,v){return n+v.weight;},0)||1;
   for(var j=0;j<4;j++){skinIndex.push(strongest[j]?strongest[j].joint:0);skinWeight.push(strongest[j]?strongest[j].weight/sum:0);}
  }
  for(var i=0;i<backSteps;i++){var n=backStart+i*2;indices.push(n,n+1,n+2,n+1,n+3,n+2);}
  var sashGeo=new T.BufferGeometry();sashGeo.setAttribute('position',new T.Float32BufferAttribute(positions,3));sashGeo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));sashGeo.setAttribute('skinIndex',new T.Uint16BufferAttribute(skinIndex,4));sashGeo.setAttribute('skinWeight',new T.Float32BufferAttribute(skinWeight,4));sashGeo.setIndex(indices);sashGeo.computeVertexNormals();
  var sash=new T.SkinnedMesh(sashGeo,new T.MeshLambertMaterial({map:ribbonTexture,color:0xffffff,side:T.DoubleSide,skinning:true}));sash.name='birthday-sash';model.add(sash);sash.bind(new T.Skeleton(body.skeleton.bones,body.skeleton.boneInverses.map(function(m){return m.clone();})),body.bindMatrix.clone());sash.frustumCulled=false;
  var hip=merge([sphere(-.025,0,0,.036,.022,.012),sphere(.025,0,0,.036,.022,.012),sphere(0,0,.006,.015,.016,.015)],pink,'birthday-hip-bow');hip.position.set(.225,.055,.165);hip.rotation.z=-.2;pelvis.add(hip);
  var tailsGeo=new T.BufferGeometry();tailsGeo.setAttribute('position',new T.Float32BufferAttribute([-.01,-.008,0,-.035,-.12,.006,.005,-.11,.012,.012,-.01,0,.025,-.13,.005,.05,-.11,.01],3));tailsGeo.computeVertexNormals();var tails=new T.Mesh(tailsGeo,new T.MeshLambertMaterial({color:0xec879d,side:T.DoubleSide}));tails.name='birthday-ribbon-tails';hip.add(tails);
  model.userData.birthday=true;return model;
 };
}());
