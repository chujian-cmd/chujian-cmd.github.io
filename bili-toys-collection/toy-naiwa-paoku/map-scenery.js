(function(){
'use strict';
// Static toy scenery stays outside the playable railway and is baked once per tile.
window.RunnerMapScenery=function(T,index,bake){
 var side=index%2===0?-1:1,variants={},cube=new T.BoxBufferGeometry(1,1,1),sphere=new T.SphereBufferGeometry(1,8,6),cone=new T.ConeBufferGeometry(1,1,8),cylinder=new T.CylinderBufferGeometry(1,1,1,8),mats={};
 function material(c){return mats[c]||(mats[c]=new T.MeshLambertMaterial({color:new T.Color(c).convertSRGBToLinear()}));}
 function part(g,geo,c,x,y,z,sx,sy,sz,rx,rz){var m=new T.Mesh(geo,material(c));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rx||0,0,rz||0);g.add(m);return m;}
 function block(g,c,x,y,z,w,h,d,rx){return part(g,cube,c,x,y,z,w,h,d,rx);}
 function ball(g,c,x,y,z,xs,ys,zs){return part(g,sphere,c,x,y,z,xs,ys,zs);}
 function roof(g,c,y,w,d){for(var r=-1;r<=1;r+=2)block(g,c,0,y,r*d*.21,w,.23,d*.56,r*.45);}
 function pine(g,x,z,height){part(g,cylinder,0x9b8779,x,.75,z,.14,1.5,.14);for(var k=0;k<3;k++){var radius=1.15-k*.26,y=1.7+k*.95;part(g,cone,0x7baca6,x,y,z,radius,height*.42,radius);part(g,cone,0xf5fbff,x,y+.15,z,radius*.88,height*.36,radius*.88);}}
 function finish(id,g){bake(g);var mesh=g.children[0];mesh.name='map-scenery-'+id;mesh.visible=false;
  // The first left tile borders the writing courtyard. Keep its dock, lamps,
  // lantern and snowbanks behind the wall, clear of every character's pose.
  if(index===0)mesh.position.x=side*3.8;
  variants[id]=mesh;}
 var g=new T.Group(),wood=0x9d7789;
 // Cherry courtyard: low tiled houses, rounded flower crowns, gate and stone lantern.
 block(g,0xf5e5d5,side*.65,1.5,0,4.8,3,7.8);roof(g,0xc89db4,3.55,5.4,8.7);
 for(var z=-2.4;z<=2.5;z+=2.4){block(g,wood,-side*1.8,1.35,z,.14,2.5,1.55);block(g,0xfff3d9,-side*1.89,1.65,z,.1,1.45,1.2);block(g,wood,-side*1.96,1.65,z,.08,.08,1.2);}
 var tx=-side*3.35,tz=-3.6;part(g,cylinder,0xb28d8b,tx,1.7,tz,.22,3.4,.22);part(g,cylinder,0xb28d8b,tx+side*.3,2.65,tz,.13,1.8,.13,0,-side*.45);
 for(var k=0;k<6;k++)ball(g,k%2?0xf2a9c8:0xffc5da,tx+Math.sin(k*2.4)*.8,3.65+(k%3)*.34,tz+Math.cos(k*2.4)*.8,1.2,1.0,1.18);
 for(var z=-3;z<=3;z+=1)block(g,wood,side*3.2,.85,z,.13,1.7,.12);block(g,wood,side*3.2,1.2,0,.18,.13,7);
 for(var post=-1;post<=1;post+=2)block(g,0xd9939b,post*1.4,1.4,5.5,.22,2.8,.22);
 block(g,0xd9939b,0,2.85,5.5,3.8,.22,.35);block(g,0xac7f92,0,3.1,5.5,4.2,.18,.6);
 block(g,0xb4b7a8,-side*3.25,.35,3,.65,.7,.65);block(g,0xb4b7a8,-side*3.25,1.0,3,.2,.8,.2);block(g,0xffe6ba,-side*3.25,1.4,3,.55,.45,.55);roof(g,0xa3b1a6,1.75,.8,1);
 // Move the miniature lantern roof alongside its lantern.
 g.children[g.children.length-1].position.x=-side*3.25;g.children[g.children.length-1].position.z+=3;g.children[g.children.length-2].position.x=-side*3.25;g.children[g.children.length-2].position.z+=3;
 finish('sakura',g);
 // Snow railway: timber cabins with steep snow roofs, fir trees and roadside drifts.
 g=new T.Group();block(g,0xab8878,0,1.65,0,4.6,3.3,7.8);
 for(var band=0;band<7;band++)block(g,band%2?0xc8a58e:0xb9937e,0,.35+band*.45,0,4.72,.15,7.92);
 roof(g,0x849ead,3.85,5.1,9);roof(g,0xf5fbff,4.0,5.22,9.12);
 for(var z=-2.3;z<=2.4;z+=2.3){block(g,0x6d8fa6,-side*2.39,1.85,z,.13,1.2,1.35);block(g,0xffedc5,-side*2.46,1.85,z,.08,.88,1.08);block(g,0xf7fbff,-side*2.5,1.23,z,.32,.12,1.55);}
 block(g,0x8b979e,side*.8,4.5,-2,.65,1.7,.7);block(g,0xf6fbff,side*.8,5.36,-2,.8,.16,.84);
 pine(g,-side*3.4,-4.4,5);pine(g,side*3.2,3.5,4.7);
 for(var k=0;k<5;k++)ball(g,0xf3f9ff,-side*(3.3+(k%2)*.3),.32,-2+k*1.5,.75,.4,.9);
 block(g,0x8eafa9,-side*3.3,.35,4.3,1.6,.18,1.4);if(index%3===0){part(g,cone,0xb2c9d9,side*11,6,-7,9,12,8);part(g,cone,0xf2f8ff,side*11,9.25,-7,4.7,6.5,4.2);}finish('snow',g);
 // Sunset goods station: long warehouse, loading dock, crates, tanks and warm streetlamps.
 g=new T.Group();block(g,index%3?0xd6a282:0xc69a91,side*.5,2.5,0,5,5,10.6);roof(g,0x9b93a6,5.55,5.5,11.3);
 for(var z=-4;z<=4;z+=2)block(g,0xe8c7a0,-side*2.07,2.5,z,.14,4.8,.16);
 block(g,0x948995,-side*2.17,1.7,0,.12,3.4,3.7);for(var z=-1.6;z<=1.7;z+=.65)block(g,0xb7a2a0,-side*2.26,1.7,z,.1,3.3,.065);
 block(g,0xd3b494,-side*2.9,.48,0,1.8,.9,10);block(g,0xf8d8a8,-side*3.3,.96,0,.25,.08,10);
 for(var k=0;k<4;k++){var z=-3.5+k*1.1;block(g,0xbfa077,-side*2.9,1.35,z,.8,.8,.8);block(g,0x8b7869,-side*3.32,1.35,z,.06,.06,.84);}
 part(g,cylinder,0xa9aaa3,side*3.2,1.6,3.8,.85,3.2,.85);ball(g,0xbcc3b7,side*3.2,3.2,3.8,.85,.25,.85);
 for(var lamp=0;lamp<2;lamp++){var z=-4+lamp*8;block(g,0x9b908a,-side*3.5,2.3,z,.14,4.6,.14);block(g,0x9b908a,-side*3.2,4.6,z,.8,.12,.14);ball(g,0xffd68d,-side*2.85,4.4,z,.25,.35,.25);}
 if(index%3===0){for(var leg=-1;leg<=1;leg+=2)block(g,0x9b908a,side*6+leg*.8,2.5,-4,.15,5,.15);part(g,cylinder,0xc6baa3,side*6,5.8,-4,1.4,1.8,1.4);part(g,cone,0x9b93a6,side*6,7,-4,1.55,.7,1.55);}finish('sunset',g);cube.dispose();sphere.dispose();cone.dispose();cylinder.dispose();Object.keys(mats).forEach(function(c){mats[c].dispose();});return variants;
};
}());
