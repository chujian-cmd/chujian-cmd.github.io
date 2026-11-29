/** 场景只读取歌曲拍数，不依赖帧率、墙钟或上一次渲染状态。 */
export const SCENE_SEQUENCE = {
    1: ['日落草地','糖果派对','海浪摇摆','午夜唱片','宇宙漫游','牛气返场'],
    2: ['纸幕开场','青蓝山谷','朱红纸风','星夜吊饰','金色声浪','纸花谢幕'],
    3: ['工厂苏醒','薄荷输送','桃粉装配','紫晶共鸣','金糖加速','彩晶合奏']
};

export const SCENE_BACKGROUNDS = {
    2:['paper-background','paper-valley','paper-wind','paper-night','paper-wind','paper-background'],
    3:['factory-background','factory-background','factory-pink','factory-violet','factory-gold','factory-background']
};
// 唱机与齿轮由矢量路径绘制，不再加载带杂边的透明贴图。
export const SCENE_ASSET_KEYS=[...new Set(Object.values(SCENE_BACKGROUNDS).flat())];

export const SCENE_PALETTES = {
    2: [
        ['#183b60','#335b77','#e5b95a','#162b47','#e38051'],
        ['#164c62','#4b8890','#f3c46a','#143749','#e69c6a'],
        ['#543448','#9e6057','#f4ca7b','#322b49','#e48662'],
        ['#182840','#3b4c71','#ead290','#14213b','#a9bbc2'],
        ['#41344b','#8e6260','#f2d380','#24243d','#e4a45d'],
        ['#264968','#6c7d86','#ffe1a0','#1a324f','#ef9f72']
    ],
    3: [
        ['#bfe6eb','#8bc8be','#f6dca2','#436d7b','#d5a5d7'],
        ['#b8e9d9','#8ccbbd','#f5e5ac','#426b70','#b4b3e4'],
        ['#f0d8e5','#d1adc7','#f9e0b5','#795e7c','#f1b6b9'],
        ['#d8d9ee','#a9afd5','#f4dba9','#585f89','#c3a5e4'],
        ['#f2e4c8','#c6d3b8','#ffe4a1','#746d63','#ecc2ab'],
        ['#d6e9eb','#aecfc9','#fff0c1','#4c7480','#e2b4d8']
    ]
};

const clamp = value => Math.max(0,Math.min(1,value));
export const smoothScene = value => { const amount=clamp(value); return amount*amount*(3-2*amount); };

/** 三关均在最接近六等分的分组预告边界换景，避免在一句中间或分数拍切换。 */
export function getSceneBoundaries(levelId,totalBeats,groups=[])
{
    if(groups.length<6)
        return Array.from({length:6},(_,index)=>Math.floor(index*totalBeats/6));
    const boundaries=[0];
    let previous=0;
    for(let phase=1;phase<6;phase++){
        let closest=previous+1;
        const last=groups.length-(6-phase);
        for(let index=closest+1;index<=last;index++)
            if(Math.abs(groups[index].previewStartBeat-phase*totalBeats/6)<Math.abs(groups[closest].previewStartBeat-phase*totalBeats/6))closest=index;
        boundaries.push(groups[closest].previewStartBeat);previous=closest;
    }
    return boundaries;
}

/** 背景用四拍换完；返场演出独立推进到谱面终点，不让两套背景长时间重影。 */
export function getSceneFrame(view, beat)
{
    const levelId=Number(view.levelId)||1;
    const totalBeats=Math.max(1,view.totalBeats||292);
    const position=Math.max(0,Math.min(totalBeats,Number.isFinite(beat)?beat:0));
    const boundaries=getSceneBoundaries(levelId,totalBeats,view.sceneGroups);
    let index=0;
    if(view.mode!=='menu')for(let phase=1;phase<6;phase++)if(position>=boundaries[phase])index=phase;
    const startBeat=boundaries[index];
    const endBeat=boundaries[index+1]??totalBeats;
    const transitionBeats=Math.min(4,(endBeat-startBeat)/2);
    const rawTransition=index===0 || view.mode==='menu' || view.reducedMotion
        ? 1 : clamp((position-startBeat)/Math.max(.001,transitionBeats));
    const finaleProgress=index===5?smoothScene((position-startBeat)/Math.max(.001,endBeat-startBeat)):0;
    return {levelId,index,previousIndex:Math.max(0,index-1),startBeat,endBeat,finaleProgress,
        transition:smoothScene(rawTransition),turn:rawTransition<1?Math.sin(rawTransition*Math.PI):0,
        beat:view.reducedMotion?0:view.mode==='menu'?Math.max(0,beat):position,
        progress:position/totalBeats,
        title:SCENE_SEQUENCE[levelId]?.[index]||SCENE_SEQUENCE[1][index]};
}

export function mixScenePalette(first,second,amount)
{
    const keys=['sky','lower','sun','dark','accent'];
    return Object.fromEntries(keys.map((key,index)=>{
        const read=color=>[1,3,5].map(offset=>parseInt(color.slice(offset,offset+2),16));
        const left=read(first[index]),right=read(second[index]);
        return [key,`rgb(${left.map((value,channel)=>Math.round(value+(right[channel]-value)*amount)).join(',')})`];
    }));
}
