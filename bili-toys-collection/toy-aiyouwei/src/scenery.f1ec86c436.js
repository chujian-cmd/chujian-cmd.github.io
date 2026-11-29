import { SCENE_BACKGROUNDS } from './scene-timeline.f1ec86c436.js';

const TAU=Math.PI*2;
const PAPER='#f1d5a1';

/** 新关卡的背景、换景遮片和舞台物件；角色与游戏提示仍由主渲染器负责。 */
export class SceneScenery
{
    constructor(renderer) { this.renderer=renderer; }

    image(key,x,y,width,height,rotation=0)
    {
        const image=this.renderer.assets.sceneImages?.[key];
        if(!image?.width)return false;
        const context=this.renderer.context;
        context.save();context.translate(x,y);context.rotate(rotation);
        context.drawImage(image,-width/2,-height/2,width,height);context.restore();
        return true;
    }

    draw(frame,palette,view)
    {
        const renderer=this.renderer,context=renderer.context;
        context.fillStyle=palette.sky;context.fillRect(0,0,1440,810);
        const plates=SCENE_BACKGROUNDS[frame.levelId];
        const current=plates[frame.index],previous=plates[frame.previousIndex];
        if(current!==previous && frame.transition<1){
            this.backdrop(previous,frame.levelId);
            context.save();context.globalAlpha=frame.transition;
            this.backdrop(current,frame.levelId);context.restore();
        }else this.backdrop(current,frame.levelId);
        // 薄色光层随乐段连续混合，保留底图的纸纤维与晶体面。
        context.save();context.globalAlpha=frame.levelId===3?.04:.1;
        context.fillStyle=palette.sky;context.fillRect(0,0,1440,810);context.restore();
        // 底图仅承担远景；遮去其自带舞台，前景只保留一套统一的接地平台。
        const floorColor=frame.levelId===2?'#243b4b':'#edf4e7';
        const floorGradient=context.createLinearGradient?.(0,350,0,565);
        if(floorGradient?.addColorStop){
            const transparent=frame.levelId===2?'rgba(36,59,75,0)':'rgba(237,244,231,0)';
            floorGradient.addColorStop(0,transparent);floorGradient.addColorStop(1,floorColor);
            context.fillStyle=floorGradient;
        }else context.fillStyle=floorColor;
        context.fillRect(0,350,1440,460);
        if(frame.levelId===3){
            const focusGradient=context.createRadialGradient?.(720,340,80,720,370,620);
            if(focusGradient?.addColorStop){
                focusGradient.addColorStop(0,'rgba(255,250,233,.16)');focusGradient.addColorStop(1,'rgba(255,250,233,0)');
                context.fillStyle=focusGradient;context.fillRect(120,120,1200,445);
            }
        }
        if(frame.levelId===2)this.paper(frame,palette,view);
        else this.factory(frame,palette,view);
    }

    /** 工厂恢复明亮糖果色，仅轻度收敛远景对比，避免灰暗和厚重的雾层。 */
    backdrop(key,levelId)
    {
        const context=this.renderer.context;
        context.save();
        if(levelId===3)context.filter='saturate(.9) contrast(.96) brightness(1.12)';
        this.image(key,720,405,1440,810);
        context.restore();
    }

    paper(frame,palette,view)
    {
        const renderer=this.renderer,context=renderer.context;
        const beat=frame.beat,pulse=renderer.beatMotion.pulse,sway=renderer.beatMotion.sway;
        // 纸景沿后方横向展开，中心保持低对比；每层纸边在同一拍点回弹。
        const layerShift=frame.index*11+frame.transition*12;
        for(let layer=0;layer<3;layer++){
            context.save();context.globalAlpha=.25+layer*.07;
            context.shadowColor='#071c30';context.shadowBlur=13;context.shadowOffsetY=7;
            const points=[[0,520]];
            for(let step=0;step<=16;step++){
                const x=step*96;
                const y=425+layer*36+Math.sin(step*.9+layer)*29
                    +Math.cos(step*.38+layer)*20-sway*(layer+1)*2;
                points.push([x+Math.sin(layer)*layerShift,y]);
            }
            points.push([1440,810],[0,810]);
            renderer.line(points,layer===1?'#c7a36d':palette.dark,2,true,layer===1?palette.accent:palette.lower);
            context.restore();
        }
        // 吊饰摆幅、灯带和纸扇的开合由拍点驱动；没有独立随机计时器。
        for(let index=0;index<9;index++){
            const x=108+index*153;
            const length=111+(index%3)*31;
            const angle=Math.sin(beat*TAU/8+index*.6)*.045;
            context.save();context.translate(x,-8);context.rotate(angle);
            renderer.line([[0,0],[0,length]],'#bca67c',1.3);
            context.shadowColor='#0a233b';context.shadowBlur=7;context.shadowOffsetY=4;
            if(index%3===0)renderer.star(0,length,15+pulse*2,PAPER,0,5,.48);
            else renderer.musicNote(0,length,.65,index%2?palette.sun:palette.accent,sway*.06);
            context.restore();
        }
        const nightAmount=this.phaseAmount(frame,3);
        if(nightAmount>0){
            context.save();context.globalAlpha=nightAmount*.47;
            context.fillStyle='#07182f';context.fillRect(0,0,1440,530);
            for(let index=0;index<34;index++){
                const x=(index*227+63)%1440,y=118+(index*61)%239;
                renderer.ellipse(x,y,index%4===0?2.5:1.2,index%4===0?2.5:1.2,PAPER);
            }context.restore();
        }
        this.paperLights(frame,palette,pulse);
        // 纸幕只掠过屏幕边缘，换景时不会遮住角色、中央数字或时间线。
        this.curtain(-20,frame.turn*34+sway*2,palette,false);
        this.curtain(1460,frame.turn*34-sway*2,palette,true);
        const hornRotation=sway*.017;
        this.paperGramophone(1310,478,hornRotation,palette);
        for(let index=0;index<3;index++){
            context.save();context.globalAlpha=.3+pulse*.22;
            context.strokeStyle=palette.sun;context.lineWidth=2;
            context.beginPath();context.arc(1247,385,28+index*13+pulse*6,-2.1,-.55);context.stroke();context.restore();
        }
        if(view.effects!==false && frame.index===5){
            const reveal=frame.finaleProgress;
            for(let index=0;index<18;index++){
                const age=(beat/12+index/18)%1;
                const x=index%2?75+index*5:1365-index*5;
                context.save();context.globalAlpha=reveal*.7*Math.sin(age*Math.PI);
                renderer.star(x+sway*9,180+age*450,7+index%4,palette.sun,age*2,5,.46);context.restore();
            }
        }
    }

    phaseAmount(frame,index)
    {
        return frame.index===index?frame.transition:frame.previousIndex===index?1-frame.transition:0;
    }

    paperLights(frame,palette,pulse)
    {
        const context=this.renderer.context;
        for(const [x,direction] of [[76,1],[1364,-1]]){
            context.save();context.globalAlpha=.065+pulse*.028;
            const lean=Math.sin(frame.beat*TAU/16)*95;
            this.renderer.line([[x,548],[x+direction*(235+lean),70],[x+direction*(375+lean),70]],palette.sun,0,true,palette.sun);
            context.restore();
        }
    }

    curtain(edge,fold,palette,flipped)
    {
        const renderer=this.renderer,context=renderer.context;
        context.save();context.translate(edge,0);if(flipped)context.scale(-1,1);
        context.shadowColor='#09182d';context.shadowBlur=17;context.shadowOffsetX=9;
        const reach=123+fold;
        renderer.line([[0,0],[reach+45,0],[reach+27,78],[reach-10,175],[reach-40,285],[81,431],[65,641],[0,663]],'#673f36',3,true,'#9d443e');
        context.shadowBlur=0;
        for(let index=0;index<6;index++){
            const x=24+index*19;
            renderer.line([[x,0],[x+fold*.3,95],[x-10+fold*.18,202],[52+index*4,423],[40+index*4,636]],index%2?'#713b37':'#b76a4c',index%2?9:4);
        }
        renderer.line([[59,423],[94,416]],PAPER,6);
        renderer.line([[85,423],[90,487]],'#b89152',5);
        context.restore();
    }

    paperFan(x,y,radius,frame,palette)
    {
        const renderer=this.renderer,context=renderer.context;
        const unfold=.88+renderer.beatMotion.pulse*.035+frame.turn*.12;
        context.save();context.translate(x,y);context.rotate(-.15+renderer.beatMotion.sway*.025);
        for(let index=0;index<11;index++){
            const angle=-Math.PI+index*Math.PI/11;
            renderer.line([[0,0],[Math.cos(angle)*radius*unfold,Math.sin(angle)*radius],
                [Math.cos(angle+Math.PI/11)*radius*unfold,Math.sin(angle+Math.PI/11)*radius]],'#a38250',1.5,true,index%2?palette.sun:PAPER);
        }context.restore();
    }

    /** 唱机直接用纸片路径绘制，避免透明贴图的白边与零散杂色。 */
    paperGramophone(x,y,rotation,palette)
    {
        const renderer=this.renderer,context=renderer.context;
        context.save();context.translate(x,y);context.rotate(rotation);
        renderer.ellipse(0,93,83,13,'#182f3c');
        renderer.line([[-65,48],[49,48],[69,65],[69,99],[-45,99],[-65,81]],'#735232',2,true,'#b7844b');
        renderer.line([[-65,48],[49,48],[69,65],[-45,65]],'#735232',2,true,'#edcb87');
        renderer.ellipse(-2,51,43,12,'#35434a','#735232',2);
        renderer.ellipse(-2,51,15,5,palette.sun);
        renderer.line([[36,44],[43,4],[19,-16]],'#735232',12);
        renderer.line([[36,44],[43,4],[19,-16]],'#d3a463',7);
        renderer.line([[24,-19],[-34,-83],[-89,-59],[-59,11],[19,-8]],'#765734',2,true,'#d1a460');
        const rim=[[-34,-83],[-66,-87],[-98,-68],[-114,-36],[-97,-2],[-59,11]];
        renderer.line(rim,'#735232',2,true,'#ecc98a');
        for(let index=0;index<rim.length-1;index++){
            renderer.line([[-49,-35],rim[index],rim[index+1]],'#a9814d',1,true,index%2?'#c99a59':'#eed398');
        }
        renderer.ellipse(-49,-35,14,22,'#7b6347','#735232',1.5);
        context.restore();
    }

    factory(frame,palette,view)
    {
        const renderer=this.renderer,context=renderer.context;
        const beat=frame.beat,pulse=renderer.beatMotion.pulse,sway=renderer.beatMotion.sway;
        // 保留底图原有的高架轨道；删除悬浮立柱、活塞、齿轮与错位的传送带贴层。
        this.factoryAmbience(frame,palette,view);
        // 主水晶的几何面只轻微上下浮动；不在角色身后堆叠高亮物件。
        for(const [x,y,size] of [[227,230,23],[1166,255,28],[116,585,23],[1336,594,25]]){
            this.crystal(x,y-sway*5,size,frame,palette);
        }
        const lampIndex=Math.floor(beat)%12;
        for(let index=0;index<12;index++){
            const x=235+index*88;
            renderer.roundedRect(x,104,44,7,3,index===lampIndex?palette.sun:'#c1d4d4');
        }
        // 段落切换用两端的折面导流板开合；中央保持可读。
        if(frame.turn>0 && view.effects!==false){
            context.save();context.globalAlpha=frame.turn*.33;
            for(const direction of [-1,1]){
                const x=direction===-1?0:1440;
                renderer.line([[x,0],[x-direction*(92+frame.turn*57),177],[x-direction*74,565],[x,621]],palette.dark,1,true,palette.accent);
            }context.restore();
        }
        if(view.effects!==false){
            for(let index=0;index<6;index++){
                const phase=(beat/16+index/6)%1;
                const x=index%2?80+index*8:1350-index*7;
                context.save();context.globalAlpha=Math.sin(phase*Math.PI)*(.16+frame.finaleProgress*.12);
                renderer.star(x,520-phase*370,4+index%3,palette.sun,0,4,.35);context.restore();
            }
        }
    }

    /** 装饰集中在舞台两侧，用同一歌曲拍数转动、流光和发散，中央保留给人物。 */
    factoryAmbience(frame,palette,view)
    {
        const renderer=this.renderer,context=renderer.context;
        const beat=frame.beat,pulse=renderer.beatMotion.pulse;
        const colorList=['#f4c2d7','#c0e4de','#ead5a4','#c9c2e9'];
        const colorShift=frame.index%4;
        for(const direction of [-1,1]){
            const mirrorX=x=>direction===-1?x:1440-x;
            // 窄曲线是装饰声光带，点光始终落在自己可见的路径上，不冒充底图运输线。
            const points=[];
            const railPoint=amount=>({x:mirrorX(34+Math.sin(amount*Math.PI)*104),y:598-amount*400});
            for(let step=0;step<=40;step++){
                const point=railPoint(step/40);points.push([point.x,point.y]);
            }
            context.save();context.globalAlpha=.65;
            renderer.line(points,'#b7d6d0',8);renderer.line(points,'#faf4d9',3);context.restore();
            for(let index=0;index<7;index++){
                const amount=(beat/20+frame.finaleProgress*1.5+index/7)%1;
                const point=railPoint(amount),radius=3.5+pulse*1.8;
                renderer.ellipse(point.x,point.y,radius+3,radius+3,'#f8f0cb');
                renderer.ellipse(point.x,point.y,radius,radius,colorList[(index+colorShift)%4]);
            }
            // 风车有支架、底座和接地阴影，转动的四片水晶叶片与原来的活塞造型不同。
            const x=mirrorX(137),y=368;
            renderer.ellipse(x,594,52,10,'#c5d5c4');
            renderer.line([[x,575],[x,y+12]],'#a5c8bf',10);
            renderer.line([[x-3,575],[x-3,y+12]],'#edf5de',3);
            renderer.roundedRect(x-32,575,64,15,5,'#d3e4cd','#a4c2ae',1.5);
            context.save();context.translate(x,y);
            context.rotate(direction*beat*TAU/16);
            const scale=1+pulse*.045;context.scale(scale,scale);
            for(let blade=0;blade<4;blade++){
                context.save();context.rotate(blade*TAU/4);
                const points=[[10,-6],[45,-23],[65,-4],[43,19],[14,9]];
                renderer.line(points,'#a9b9b1',1.5,true,colorList[(blade+colorShift)%4]);
                renderer.line([[13,0],[45,-17],[61,-4]],'#fff8e8',1.5);
                context.restore();
            }
            renderer.ellipse(0,0,14,14,'#f6e7ad','#a6bab0',1.5);
            renderer.ellipse(-3,-3,4,4,'#fff8e8');context.restore();
            // 四枚悬挂晶片随四拍轻摆，挂线连接到画面上沿。
            for(let index=0;index<2;index++){
                const hangX=mirrorX(83+index*98),hangY=182+index*45;
                const angle=Math.sin(beat*TAU/8+index)*.07;
                context.save();context.translate(hangX,117);context.rotate(direction*angle);
                renderer.line([[0,0],[0,hangY-117]],'#bdc9bb',1.5);
                this.crystal(0,hangY-117,12+index*3,frame,{...palette,accent:colorList[(index+colorShift)%4],dark:'#a4b6ac'});
                context.restore();
            }
            if(view.effects!==false){
                for(let index=0;index<3;index++){
                    const cycle=(beat/12+index/3)%1;
                    const x=mirrorX(35+index*42+Math.sin(cycle*TAU)*6),y=540-cycle*310;
                    context.save();context.globalAlpha=Math.sin(cycle*Math.PI)*.75;
                    if(index===1)renderer.musicNote(x,y,.6,colorList[(index+colorShift)%4],direction*.14);
                    else renderer.star(x,y,7+pulse*2,colorList[(index+colorShift)%4],cycle*TAU/4,4,.4);
                    context.restore();
                }
            }
        }
        // 高位细弧和闪点呼应每个乐句；高度避开中央点击次数框。
        context.save();context.globalAlpha=.2+pulse*.14;
        context.beginPath();context.moveTo(270,178);context.bezierCurveTo(520,107,920,107,1170,178);
        context.strokeStyle='#f7df9f';context.lineWidth=3;context.stroke();context.restore();
        for(let index=0;index<9;index++){
            const x=290+index*108,t=index/8;
            const y=174-Math.sin(t*Math.PI)*42;
            const active=Math.floor(beat)%9===index;
            context.save();context.globalAlpha=active?.85:.33;
            renderer.star(x,y,active?6+pulse*2:4,colorList[(index+colorShift)%4],0,4,.4);
            context.restore();
        }
    }

    conveyor(x,y,width,frame,palette,upper)
    {
        const renderer=this.renderer,context=renderer.context;
        const height=upper?25:45;
        context.save();context.beginPath();context.rect(x,y-30,width,height+66);context.clip();
        renderer.roundedRect(x-20,y,width+40,height,9,'#8bbab8','#a1b7c0',1);
        renderer.roundedRect(x-20,y+5,width+40,height-12,5,'#c9e6d6');
        renderer.line([[x,y+height],[x+width,y+height]],'#d9c3d5',6);
        const travel=(frame.beat*24)%72;
        for(let index=-1;index<width/72+2;index++){
            const pos=x+index*72+travel;
            renderer.line([[pos,y+8],[pos+14,y+height/2],[pos,y+height-12]],'#9ab9c3',2);
            renderer.ellipse(pos+34,y+height-9,3,3,'#f5f3d3','#b3bfc2',1);
            if(!upper && index%4===0)this.crystal(pos+12,y-9,9,frame,palette);
        }context.restore();
    }

    gear(x,y,radius,rotation,palette)
    {
        const points=[];
        for(let index=0;index<32;index++){
            const angle=rotation+index*TAU/32;
            const distance=radius*(index%4<2?1:.83);
            points.push([x+Math.cos(angle)*distance,y+Math.sin(angle)*distance]);
        }
        this.renderer.line(points,'#87939c',2,true,'#b7afc8');
        this.renderer.ellipse(x,y,radius*.64,radius*.64,'#e0d4ae','#9f9595',2);
        this.renderer.ellipse(x,y,radius*.43,radius*.43,'#a9c9c4','#8da8a8',2);
        for(let index=0;index<4;index++){
            const angle=rotation+index*TAU/4;
            this.renderer.line([[x+Math.cos(angle)*radius*.24,y+Math.sin(angle)*radius*.24],
                [x+Math.cos(angle)*radius*.56,y+Math.sin(angle)*radius*.56]],'#e9e4cd',radius*.11);
        }
        this.renderer.ellipse(x,y,radius*.18,radius*.18,'#718d98','#617b85',2);
    }

    crystal(x,y,size,frame,palette)
    {
        const renderer=this.renderer;
        renderer.line([[x,y-size],[x+size*.58,y],[x,y+size],[x-size*.58,y]],palette.dark,1,true,palette.accent);
        renderer.line([[x,y-size],[x,y+size],[x-size*.58,y]],palette.dark,1,true,'#f6e8ee');
        renderer.line([[x-size*.58,y],[x+size*.58,y]],palette.dark,1);
    }

    stage(frame,palette,view)
    {
        const renderer=this.renderer,context=renderer.context;
        const isPaper=frame.levelId===2;
        const pulse=renderer.beatMotion.pulse;
        // 两种材质共用同一平台轮廓和落点，底图原有舞台已在远景层淡去。
        renderer.ellipse(720,606,574,35,isPaper?'#172e3a':'#adbfbd');
        renderer.roundedRect(180,518,1080,76,26,isPaper?'#b28a59':'#b7cbc8',isPaper?'#59472f':'#8caaa8',2);
        renderer.ellipse(720,531,540,53,isPaper?'#dabc88':'#e1e8d8',isPaper?'#7f603d':'#91aaa7',2);
        if(isPaper)for(let index=0;index<52;index++){
            const x=188+index*21;
            renderer.line([[x,566],[x,585]],index%2?'#bb976a':'#92744f',1.2);
        }
        for(let index=0;index<3;index++){
            const x=view.mode==='menu'?650+index*235:400+index*320;
            renderer.ellipse(x,539,115,20,isPaper?'#ad7652':'#b0c5bd',isPaper?'#7f603d':'#91aaa7',1.5);
            renderer.ellipse(x,534,113,19,isPaper?'#edce91':'#f1e8c8',isPaper?'#9e7b48':'#a9b8a0',1.5);
            if(isPaper)for(let line=0;line<7;line++)renderer.line([[x-98+line*30,538],[x-93+line*30,548]],'#b49363',1);
        }
        for(let index=0;index<17;index++){
            const x=237+index*60,y=577+Math.sin(index*.5)*5;
            renderer.ellipse(x,y,3+pulse*1.4,3+pulse*1.4,palette.sun,isPaper?'#7b5e3a':'#8ba49e',1);
        }
        // 收尾灯带独立推进，背景四拍切完后仍随歌曲逐步完成谢幕。
        if(frame.index===5){
            const width=980*frame.finaleProgress;
            renderer.roundedRect(230,592,width,4,2,palette.sun);
        }
    }
}
