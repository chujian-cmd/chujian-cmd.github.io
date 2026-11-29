/* Standalone authored clips. No changes to the game's animation system. */
(function(root){
'use strict';
var times=[0,.08,.20,.36,.50,.65,.80,.92,1];
var shared={pelvis:[4,5,2,0,0,2,4,7,4],spine:[7,8,5,3,3,4,7,10,7],chest:[0,2,2,1,1,2,2,2,0],neck:[0,-3,-3,-2,-2,-2,-3,-3,0],head:[0,0,0,0,0,0,0,0,0]};
var defs=[
 {id:'a',name:'01 抬臂收腿',source:'5–6 秒',range:'5.250–6.250',note:'双臂先抬到斜上方，双膝收起；下降时手臂逐渐展开、双腿伸出。',
 armL:[8,30,65,82,82,74,58,25,8],armR:[-8,-30,-65,-82,-82,-74,-58,-25,-8],armX:[5,-8,-12,-15,-15,-8,0,8,5],elbow:[-25,-38,-60,-68,-65,-50,-28,-20,-25],
 hipL:[-36,-32,-52,-60,-58,-48,-30,-18,-36],hipR:[20,-5,-40,-52,-50,-42,-20,8,20],kneeL:[30,55,118,145,140,118,68,32,30],kneeR:[64,70,122,145,140,115,70,44,64],twist:[0,0,0,0,0,0,0,0,0]},
 {id:'b',name:'02 跑姿跨跳',source:'7–8 秒',range:'7.292–8.292',note:'双臂保持较低，前腿提膝、后腿折起；腾空保留跑步的前后错位。',
 armL:[8,10,13,14,14,14,24,30,8],armR:[-8,-8,-10,-12,-12,-14,-22,-25,-8],armX:[18,15,12,10,10,12,4,-5,18],elbow:[-28,-30,-32,-32,-32,-30,-24,-20,-28],
 hipL:[-36,-42,-58,-60,-60,-55,-42,-22,-36],hipR:[20,20,22,22,22,18,8,0,20],kneeL:[30,38,45,48,48,46,36,26,30],kneeR:[64,72,88,90,90,82,66,46,64],twist:[0,1,2,2,2,1,0,-1,0]},
 {id:'c',name:'03 展臂交替跨跳',source:'12–13 秒',range:'11.792–12.792',note:'双臂向两侧打开并交替抬高，身体轻微左右摆动，双腿随之交换前后。',
 armL:[8,45,72,52,82,60,68,28,8],armR:[-8,-65,-52,-82,-50,-74,-60,-28,-8],armX:[5,-8,-10,3,-6,3,0,5,5],elbow:[-25,-18,-12,-22,-12,-20,-16,-22,-25],
 hipL:[-36,-58,-62,-15,16,-18,-50,-20,-36],hipR:[20,15,20,-45,-58,-42,12,5,20],kneeL:[30,52,74,66,88,60,45,28,30],kneeR:[64,86,82,55,66,60,74,46,64],twist:[0,-4,-5,4,5,-4,-3,1,0]}
];
function build(THREE,definition){
 var tracks=[],q=new THREE.Quaternion(),e=new THREE.Euler(),d=Math.PI/180;
 function rot(name,x,y,z){var v=[];for(var i=0;i<times.length;i++){q.setFromEuler(e.set((Array.isArray(x)?x[i]:x)*d,(Array.isArray(y)?y[i]:y)*d,(Array.isArray(z)?z[i]:z)*d));v.push(q.x,q.y,q.z,q.w);}tracks.push(new THREE.QuaternionKeyframeTrack(name+'.quaternion',times,v));}
 Object.keys(shared).forEach(function(n){rot(n,shared[n],n==='spine'?definition.twist:0,n==='pelvis'?definition.twist:0);});
 rot('arm_L',definition.armX,0,definition.armL);rot('arm_R',definition.armX.map(function(x){return -x*.6;}),0,definition.armR);
 ['L','R'].forEach(function(side){rot('elbow_'+side,definition.elbow,0,0);var sign=side==='L'?1:-1;var wrists=definition.id==='a'?{x:[0,-8,-22,-28,-26,-18,-8,0,0],y:[0,12,28,38,38,28,15,4,0],z:[0,3,8,12,12,9,5,0,0]}:definition.id==='b'?{x:[0,-4,-8,-10,-10,-8,-5,0,0],y:[0,5,12,15,15,12,8,3,0],z:[0,0,3,4,4,3,2,0,0]}:{x:[0,-8,-15,-12,-18,-12,-10,-4,0],y:[0,18,28,22,32,24,20,8,0],z:[0,5,10,6,12,8,6,2,0]};rot('hand_'+side,wrists.x,wrists.y.map(function(v){return sign*v;}),wrists.z.map(function(v){return sign*v;}));rot('clavicle_'+side,0,0,0);rot('hip_'+side,definition['hip'+side],0,0);rot('knee_'+side,definition['knee'+side],0,0);rot('ankle_'+side,definition.id==='a'?[-8,-18,-48,-65,-64,-52,-25,-8,-8]:[-8,-12,-18,-22,-20,-14,-6,-3,-8],0,0);});
 tracks.push(new THREE.VectorKeyframeTrack('root.position',[0,1],[0,-.5361688137,0,0,-.5361688137,0]));rot('root',0,0,0);
 return new THREE.AnimationClip('Jump_'+definition.id.toUpperCase(),1,tracks);
}
root.MilkfrogMotions={definitions:defs,build:build};
})(typeof window==='undefined'?globalThis:window);
