import { getCharacter, getGlassesAmount, getGlassesTransition } from './characters.f1ec86c436.js';
import { getBeatMotion } from './motion.f1ec86c436.js';
import { BEAT_DURATION } from './tempo.f1ec86c436.js';
import { getSceneFrame, SCENE_PALETTES, mixScenePalette } from './scene-timeline.f1ec86c436.js';
import { SceneScenery } from './scenery.f1ec86c436.js';

const INK = '#252b29';
const CREAM = '#fff9e9';
const TAU = Math.PI * 2;
const CHARACTER_LIST = [
    { id: 'crimson', name: '赤红头牛', syllable: '哎', color: '#e65f4d', soft: '#ffc4a9' },
    { id: 'pink', name: '浅红头牛', syllable: '呦', color: '#e895a0', soft: '#ffdbe0' },
    { id: 'cow', name: '头牛', syllable: '喂', color: '#e5af42', soft: '#ffe59b' }
];
const SCENE_LIST = [
    { sky: '#f9edcf', lower: '#bad4b0', sun: '#ed956b', dark: '#39634e', accent: '#f7cc5c', title: '日落草地', number: '01' },
    { sky: '#f7dfce', lower: '#edb5ad', sun: '#f5c355', dark: '#9d6469', accent: '#bbd6b6', title: '糖果派对', number: '02' },
    { sky: '#d6ebdf', lower: '#6faea9', sun: '#f7dc89', dark: '#245d64', accent: '#f4af84', title: '海浪摇摆', number: '03' },
    { sky: '#2c494d', lower: '#36625d', sun: '#ef9f83', dark: '#1c353a', accent: '#e8d474', title: '午夜唱片', number: '04' },
    { sky: '#253a49', lower: '#3d5f68', sun: '#eebc76', dark: '#182b37', accent: '#9bcfc2', title: '宇宙漫游', number: '05' },
    { sky: '#f7e4ba', lower: '#a9c9a0', sun: '#ed956b', dark: '#39634e', accent: '#f3bf4b', title: '牛气返场', number: '06' }
];

function clamp(value, minimum = 0, maximum = 1) { return Math.max(minimum, Math.min(maximum, value)); }
function mixColor(first, second, amount) {
    const read = color => [1, 3, 5].map(index => parseInt(color.slice(index, index + 2), 16));
    const firstRgb = read(first), secondRgb = read(second);
    return `rgb(${firstRgb.map((component, index) => Math.round(component + (secondRgb[index] - component) * amount)).join(',')})`;
}

/** 以固定设计坐标绘制舞台；音频时钟、判定和输入由宿主负责。 */
export class StageRenderer {
    constructor(canvas, characterAssets) {
        this.canvas = canvas;
        this.context = canvas.getContext('2d', { alpha: false });
        this.assets = characterAssets || { manifest: {}, images: {} };
        this.scenery = new SceneScenery(this);
        this.width = 1440;
        this.height = 810;
        this.pixelRatio = 1;
        this._sectionIndex = 0;
        this.resize(canvas.clientWidth || 1440, canvas.clientHeight || 810, globalThis.devicePixelRatio || 1);
    }

    /** CSS 尺寸以像素传入，内部限制像素倍率，避免手机占用过大的画布。 */
    resize(width, height, devicePixelRatio = 1) {
        this.width = Math.max(1, width);
        this.height = Math.max(1, height);
        this.pixelRatio = Math.min(2, Math.max(1, devicePixelRatio));
        this.canvas.width = Math.round(this.width * this.pixelRatio);
        this.canvas.height = Math.round(this.height * this.pixelRatio);
    }

    /** view 只读；优先读取歌曲/标题拍数，暂停与重开均不依赖墙钟或上一次绘制状态。 */
    render(view = {}, timeMs = 0) {
        const context = this.context;
        const beat = Number.isFinite(view.beat) ? view.beat : timeMs / (BEAT_DURATION * 1000);
        this.beatMotion = view.reducedMotion ? {phase:0,pulse:0,sway:0} : getBeatMotion(beat);
        const frame = getSceneFrame(view,beat);
        const sectionIndex = frame.index;
        this._sectionIndex = sectionIndex;
        const easedTransition = frame.transition;
        const scene = SCENE_LIST[sectionIndex];
        const previousScene = SCENE_LIST[frame.previousIndex];
        const palette = SCENE_PALETTES[frame.levelId]
            ? mixScenePalette(SCENE_PALETTES[frame.levelId][frame.previousIndex],SCENE_PALETTES[frame.levelId][sectionIndex],easedTransition)
            : Object.fromEntries(['sky', 'lower', 'sun', 'dark', 'accent'].map(key => [key, mixColor(previousScene[key], scene[key], easedTransition)]));
        const time = view.reducedMotion ? 0 : beat;
        const beatPulse = this.beatMotion.pulse;
        const scale = Math.min(this.canvas.width / 1440, this.canvas.height / 810);
        const offsetX = (this.canvas.width - 1440 * scale) / 2;
        const offsetY = (this.canvas.height - 810 * scale) / 2;
        context.setTransform(1, 0, 0, 1, 0, 0);
        context.fillStyle = palette.sky;
        context.fillRect(0, 0, this.canvas.width, this.canvas.height);
        context.setTransform(scale, 0, 0, scale, offsetX, offsetY);
        context.lineJoin = 'round';
        context.lineCap = 'round';
        context.imageSmoothingEnabled = true;
        if(frame.levelId===1){
            this.drawLegacyTransition(frame,time,beatPulse,view);
            this.drawStage(palette,time,beatPulse,{...view,finaleProgress:frame.finaleProgress});
        }else{
            this.scenery.draw(frame,palette,view);
            this.scenery.stage(frame,palette,view);
        }
        if(view.mode==='menu' && frame.levelId!==1){
            context.save();context.globalAlpha=.96;
            this.roundedRect(52,112,540,485,24,CREAM);context.restore();
        }
        this.drawCharacters(palette, time, beatPulse, view);
        if ((view.mode === 'playing' || view.mode === 'paused') && view.showTimeline !== false) this.drawTimeline(view, palette, beatPulse);
        this.drawFeedback(view, time);
    }

    /** 第一关保留原布景；用两层离屏画布交叉混合几何图形，避免仅变色却突然换物件。 */
    drawLegacyTransition(frame,time,pulse,view)
    {
        if(frame.index===0 || frame.transition>=1){
            this.drawBackdrop(SCENE_LIST[frame.index],frame.index,time,pulse,view);return;
        }
        if(!this.legacyLayers){
            const createLayer=()=>{
                if(typeof OffscreenCanvas!=='undefined')return new OffscreenCanvas(1440,810);
                if(typeof document!=='undefined'){
                    const canvas=document.createElement('canvas');canvas.width=1440;canvas.height=810;return canvas;
                }
                return null;
            };
            this.legacyLayers=[createLayer(),createLayer()];
        }
        if(!this.legacyLayers[0]){
            this.drawBackdrop(SCENE_LIST[frame.index],frame.index,time,pulse,view);return;
        }
        const mainContext=this.context;
        for(const [layerIndex,sceneIndex] of [frame.previousIndex,frame.index].entries()){
            const layer=this.legacyLayers[layerIndex];
            const layerContext=layer.getContext('2d');
            layerContext.setTransform(1,0,0,1,0,0);layerContext.clearRect(0,0,1440,810);
            layerContext.lineJoin='round';layerContext.lineCap='round';
            try{
                this.context=layerContext;
                this.drawBackdrop(SCENE_LIST[sceneIndex],sceneIndex,time,pulse,view);
            }finally{this.context=mainContext;}
            mainContext.save();mainContext.globalAlpha=layerIndex===0?1:frame.transition;
            mainContext.drawImage(layer,0,0);mainContext.restore();
        }
    }

    shape(fill, stroke = INK, lineWidth = 3) {
        this.context.fillStyle = fill;
        this.context.strokeStyle = stroke;
        this.context.lineWidth = lineWidth;
    }

    ellipse(x, y, radiusX, radiusY, fill, stroke = null, lineWidth = 3) {
        const context = this.context;
        context.beginPath(); context.ellipse(x, y, radiusX, radiusY, 0, 0, TAU);
        context.fillStyle = fill; context.fill();
        if (stroke) { context.strokeStyle = stroke; context.lineWidth = lineWidth; context.stroke(); }
    }

    roundedRect(x, y, width, height, radius, fill, stroke = null, lineWidth = 3) {
        const context = this.context;
        context.beginPath(); context.roundRect(x, y, width, height, radius);
        context.fillStyle = fill; context.fill();
        if (stroke) { context.strokeStyle = stroke; context.lineWidth = lineWidth; context.stroke(); }
    }

    line(pointList, stroke = INK, lineWidth = 3, isClosed = false, fill = null) {
        const context = this.context;
        context.beginPath(); context.moveTo(pointList[0][0], pointList[0][1]);
        pointList.slice(1).forEach(point => context.lineTo(point[0], point[1]));
        if (isClosed) context.closePath();
        if (fill) { context.fillStyle = fill; context.fill(); }
        context.strokeStyle = stroke; context.lineWidth = lineWidth; context.stroke();
    }

    text(text, x, y, size, fill = INK, weight = 700, align = 'center') {
        const context = this.context;
        context.font = `${weight} ${size}px "Microsoft YaHei", "PingFang SC", sans-serif`;
        context.fillStyle = fill; context.textAlign = align; context.textBaseline = 'middle'; context.fillText(text, x, y);
    }

    star(x, y, radius, fill, rotation = 0, points = 4, innerRatio = 0.38) {
        const pointList = [];
        for (let index = 0; index < points * 2; index++) {
            const angle = rotation + index * Math.PI / points - Math.PI / 2;
            const length = index % 2 === 0 ? radius : radius * innerRatio;
            pointList.push([x + Math.cos(angle) * length, y + Math.sin(angle) * length]);
        }
        this.line(pointList, INK, 2.5, true, fill);
    }

    cloud(x, y, scale, fill) {
        const context = this.context;
        context.save(); context.translate(x, y); context.scale(scale, scale);
        context.beginPath(); context.moveTo(-58, 20); context.bezierCurveTo(-86, 18, -83, -14, -58, -17);
        context.bezierCurveTo(-55, -55, -14, -61, 4, -35); context.bezierCurveTo(31, -57, 62, -39, 60, -15);
        context.bezierCurveTo(92, -9, 86, 23, 61, 23); context.closePath();
        this.shape(fill, INK, 2.5); context.fill(); context.stroke(); context.restore();
    }

    drawBackdrop(palette, sectionIndex, time, beatPulse, view) {
        const context = this.context;
        context.fillStyle = palette.sky; context.fillRect(0, 0, 1440, 810);
        // 细纸纹在全部乐段保持一致；固定点位无需随机数或离屏纹理。
        context.globalAlpha = 0.065;
        for (let index = 0; index < 210; index++) {
            const x = (index * 173.7) % 1440, y = (index * 97.37) % 810;
            context.fillStyle = INK; context.fillRect(x, y, index % 4 === 0 ? 3 : 1, 1);
        }
        context.globalAlpha = 1;
        const isNight = sectionIndex === 3 || sectionIndex === 4;
        if (sectionIndex === 0 || sectionIndex === 5) {
            this.drawSun(1190, 270, 96 + beatPulse * 4, palette.sun, time, sectionIndex === 5);
            this.cloud(165 + this.beatMotion.sway * 6, 215, .9, CREAM);
            this.cloud(950 - this.beatMotion.sway * 6, 180, .55, CREAM);
            context.beginPath(); context.moveTo(0, 405); context.bezierCurveTo(240, 285, 350, 440, 595, 351);
            context.bezierCurveTo(870, 255, 1120, 441, 1440, 347); context.lineTo(1440, 810); context.lineTo(0, 810); context.closePath();
            this.shape(palette.lower); context.fill(); context.stroke();
            context.beginPath(); context.moveTo(0, 485); context.bezierCurveTo(320, 380, 490, 500, 750, 445);
            context.bezierCurveTo(1080, 350, 1240, 510, 1440, 457); context.lineTo(1440, 810); context.lineTo(0, 810); context.closePath();
            context.fillStyle = palette.dark; context.globalAlpha = .12; context.fill(); context.globalAlpha = 1;
            if (view.mode !== 'menu') this.flower(115, 528, 32, palette.sun, this.beatMotion.sway * .12);
            this.flower(1316, 536, 42, palette.accent, -this.beatMotion.sway * .12);
            if (view.mode !== 'menu') this.flower(85, 625, 21, CREAM, this.beatMotion.sway * .12);
            this.flower(1373, 651, 19, palette.sun, this.beatMotion.sway * .12);
            for (let index = 0; index < 9; index++) {
                const x = 70 + index * 163;
                if (x > 230 && x < 1190) continue;
                this.line([[x, 670], [x - 8, 652], [x, 660], [x + 10, 643]], palette.dark, 2);
            }
        } else if (sectionIndex === 1) {
            for (let index = 0; index < 11; index++) {
                const x = index * 150 - 45;
                this.line([[x - 65, -20], [x + 130, 430]], '#ffffff', 38);
            }
            context.globalAlpha = .22; context.fillStyle = palette.lower; context.fillRect(0, 0, 1440, 650); context.globalAlpha = 1;
            for (let index = 0; index < 7; index++) {
                const x = 60 + index * 230, y = 250 + (index % 2) * 90 - beatPulse * 7;
                this.candy(x, y, 28 + (index % 3) * 7, index % 2 ? palette.accent : palette.sun, this.beatMotion.sway * .12 + index);
            }
            this.waveBand(433, 28, palette.lower, time * TAU / 4);
            this.waveBand(471, 21, '#e4a49e', time * TAU / 4 + .4);
            this.lollipop(123, 575, 58, palette.accent, this.beatMotion.sway * .1);
            this.lollipop(1328, 577, 72, palette.sun, -this.beatMotion.sway * .1);
        } else if (sectionIndex === 2) {
            this.drawSun(1194, 255, 80, palette.sun, time, false);
            this.cloud(182, 215, .7, CREAM); this.cloud(999, 180, .5, CREAM);
            this.waveBand(365, 17, '#9ccdc0', time * TAU / 4);
            this.waveBand(414, 22, palette.lower, time * TAU / 4 + .4);
            this.waveBand(469, 17, palette.dark, time * TAU / 4 + .8);
            for (let index = 0; index < 8; index++) {
                const x = (index * 199 + 50) % 1530 - 45 + this.beatMotion.sway * 6;
                const y = 380 + Math.sin(index * 2) * 25;
                this.line([[x - 10, y], [x, y - 6], [x + 10, y]], CREAM, 2);
            }
            this.seashell(110, 598, 45, palette.sun);
            this.seashell(1334, 591, 62, palette.accent);
            for (let index = 0; index < 14; index++) {
                const x = 49 + index * 103, y = 235 + ((index * 71) % 215);
                const lift = beatPulse * (8+index%4);
                context.globalAlpha = .25;
                this.ellipse(x, y - lift, 3 + index % 5, 3 + index % 5, CREAM);
                context.globalAlpha = 1;
            }
        } else if (sectionIndex === 3) {
            this.ellipse(1190, 239, 76, 76, palette.sun, INK, 3);
            this.ellipse(1215, 216, 67, 65, palette.sky);
            for (let index = 0; index < 15; index++) {
                const x = index * 112 - 40;
                const height = 70 + (index * 53) % 180;
                this.roundedRect(x, 458 - height, 105, height + 70, 3, index % 2 ? '#45666a' : palette.dark, INK, 2);
                for (let row = 0; row < Math.floor(height / 28); row++) {
                    for (let column = 0; column < 3; column++) {
                        if ((row * 3 + column + index) % 4 !== 0) continue;
                        this.roundedRect(x + 13 + column * 29, 477 - height + row * 28, 12, 15, 2, palette.accent);
                    }
                }
            }
            this.disc(117, 416, 84, palette.sun, this.beatMotion.sway * .14);
            this.roundedRect(1230, 351, 138, 93, 12, palette.dark, palette.accent, 3);
            this.line([[1299, 351], [1299, 304]], palette.accent, 3);
            this.waveBand(485, 9, palette.lower, time * TAU / 4);
        } else {
            for (let index = 0; index < 36; index++) {
                const x = (index * 173 + 89) % 1440, y = 146 + (index * 89) % 300;
                const radius = index % 4 === 0 ? 7 : 2.3;
                context.globalAlpha = .45 + beatPulse * .25;
                if (radius > 3) this.star(x, y, radius + beatPulse * 2, palette.accent, index, 4);
                else this.ellipse(x, y, radius, radius, CREAM);
                context.globalAlpha = 1;
            }
            context.save(); context.translate(1205, 302); context.rotate(-.32);
            this.ellipse(0, 0, 100, 100, palette.sun, INK, 3);
            context.beginPath(); context.ellipse(0, 0, 156, 30, 0, 0, Math.PI);
            context.strokeStyle = palette.accent; context.lineWidth = 18; context.stroke();
            context.beginPath(); context.ellipse(0, 0, 156, 30, 0, 0, Math.PI);
            context.strokeStyle = INK; context.lineWidth = 3; context.stroke();
            this.ellipse(-32, -20, 17, 12, '#d99f64'); this.ellipse(34, 24, 25, 16, '#d99f64');
            context.restore();
            this.ellipse(127, 419, 51, 51, '#8bb8ae', INK, 3);
            this.ellipse(113, 399, 11, 9, '#598f88');
            this.waveBand(493, 14, palette.lower, time * TAU / 4);
        }
        if (view.effects !== false) {
            const decorativeColor = isNight ? palette.accent : palette.dark;
            this.star(257, 282 - beatPulse * 6, 12 + beatPulse * 2, palette.accent, this.beatMotion.sway * .1);
            this.star(1117, 195 - beatPulse * 6, 10, palette.sun, -.2);
            this.musicNote(201, 368 - beatPulse * 8, 1, decorativeColor, -.15+this.beatMotion.sway*.1);
            this.musicNote(1261, 488 - beatPulse * 8, .85, decorativeColor, .16+this.beatMotion.sway*.1);
        }
        // 首页左侧留给 DOM 标题，纸片同时隔开背景图形与正文。
        if (view.mode === 'menu') {
            context.globalAlpha = .79;
            this.roundedRect(52, 112, 540, 485, 24, CREAM);
            context.globalAlpha = 1;
        }
    }

    drawSun(x, y, radius, fill, time, finale) {
        const context = this.context;
        context.save(); context.translate(x, y); context.rotate(this.beatMotion.sway * .05);
        for (let index = 0; index < 16; index++) {
            const angle = index * TAU / 16;
            this.line([[Math.cos(angle) * (radius + 11), Math.sin(angle) * (radius + 11)], [Math.cos(angle) * (radius + 24), Math.sin(angle) * (radius + 24)]], INK, 3);
        }
        context.restore();
        this.ellipse(x, y, radius, radius, fill, INK, 3);
        this.ellipse(x - 24, y - 5, 4, 7, INK); this.ellipse(x + 24, y - 5, 4, 7, INK);
        context.beginPath(); context.arc(x, y + 7, finale ? 23 : 18, .2, Math.PI - .2); context.strokeStyle = INK; context.lineWidth = 3; context.stroke();
        this.ellipse(x - 44, y + 13, 10, 5, '#df7659'); this.ellipse(x + 44, y + 13, 10, 5, '#df7659');
    }

    waveBand(y, amplitude, fill, phase) {
        const context = this.context;
        context.beginPath(); context.moveTo(0, y);
        for (let x = 0; x <= 1450; x += 12) context.lineTo(x, y + Math.sin(x / 90 + phase) * amplitude);
        context.lineTo(1440, 810); context.lineTo(0, 810); context.closePath();
        this.shape(fill, INK, 2.5); context.fill(); context.stroke();
    }

    flower(x, y, radius, fill, rotation) {
        const context = this.context;
        this.line([[x, y + radius], [x, y + 93]], INK, 3);
        this.ellipse(x + 15, y + 62, 18, 7, '#7caa80', INK, 2);
        context.save(); context.translate(x, y); context.rotate(rotation);
        for (let index = 0; index < 6; index++) {
            const angle = index * TAU / 6;
            this.ellipse(Math.cos(angle) * radius * .63, Math.sin(angle) * radius * .63, radius * .53, radius * .53, fill, INK, 2);
        }
        this.ellipse(0, 0, radius * .39, radius * .39, CREAM, INK, 2);
        context.restore();
    }

    candy(x, y, radius, fill, rotation) {
        const context = this.context;
        context.save(); context.translate(x, y); context.rotate(rotation);
        this.line([[-radius + 2, 0], [-radius * 1.6, -radius * .6], [-radius * 1.6, radius * .6]], INK, 2, true, CREAM);
        this.line([[radius - 2, 0], [radius * 1.6, -radius * .6], [radius * 1.6, radius * .6]], INK, 2, true, CREAM);
        this.ellipse(0, 0, radius, radius * .72, fill, INK, 2.5);
        this.line([[-radius * .35, -radius * .55], [radius * .4, radius * .5]], CREAM, 6);
        context.restore();
    }

    lollipop(x, y, radius, fill, rotation) {
        this.line([[x, y], [x, y + 103]], INK, 9); this.line([[x, y], [x, y + 103]], CREAM, 5);
        this.ellipse(x, y, radius, radius, fill, INK, 3);
        const context = this.context;
        context.beginPath();
        for (let index = 0; index < 95; index++) {
            const angle = index * .145 + rotation;
            const length = index * radius / 104;
            const pointX = x + Math.cos(angle) * length, pointY = y + Math.sin(angle) * length;
            if (index === 0) context.moveTo(pointX, pointY); else context.lineTo(pointX, pointY);
        }
        context.strokeStyle = CREAM; context.lineWidth = 9; context.stroke();
    }

    seashell(x, y, radius, fill) {
        const context = this.context;
        context.save(); context.translate(x, y);
        context.beginPath(); context.moveTo(0, radius * .6);
        context.bezierCurveTo(-radius * 1.6, -radius * .5, -radius * .3, -radius * 1.35, 0, -radius * .8);
        context.bezierCurveTo(radius * .3, -radius * 1.35, radius * 1.6, -radius * .5, 0, radius * .6);
        this.shape(fill, INK, 3); context.fill(); context.stroke();
        for (let index = -2; index <= 2; index++) this.line([[0, radius * .5], [index * radius * .28, -radius * .61]], INK, 2);
        context.restore();
    }

    disc(x, y, radius, label, rotation) {
        const context = this.context;
        this.ellipse(x, y, radius, radius, INK, '#131d1d', 3);
        for (let index = 1; index <= 4; index++) {
            context.beginPath(); context.ellipse(x, y, radius * (.36 + index * .12), radius * (.36 + index * .12), 0, 0, TAU);
            context.strokeStyle = '#527071'; context.lineWidth = 1.5; context.stroke();
        }
        this.ellipse(x, y, radius * .31, radius * .31, label, INK, 2);
        this.ellipse(x, y, 4, 4, CREAM);
        context.save(); context.translate(x, y); context.rotate(rotation);
        this.line([[radius * .4, -radius * .4], [radius * .64, -radius * .64]], '#78918d', 4);
        context.restore();
    }

    musicNote(x, y, scale, fill, rotation) {
        const context = this.context;
        context.save(); context.translate(x, y); context.rotate(rotation); context.scale(scale, scale);
        this.ellipse(-7, 10, 10, 7, fill);
        this.line([[2, 10], [2, -27], [23, -20], [23, -8]], fill, 5);
        context.restore();
    }

    drawStage(palette, time, beatPulse, view) {
        const context = this.context;
        const isNight = this._sectionIndex === 3 || this._sectionIndex === 4;
        this.ellipse(723, 617, 579, 49, isNight ? '#173238' : '#64845c');
        context.globalAlpha = .15; this.ellipse(723, 617, 579, 49, INK); context.globalAlpha = 1;
        this.roundedRect(175, 515, 1090, 100, 42, '#d9bf8a', INK, 3);
        this.ellipse(720, 528, 545, 69, '#f9e7b8', INK, 3);
        this.ellipse(720, 530, 504, 48, '#fff1ce', '#d7c498', 1.5);
        for (let index = 0; index < 19; index++) {
            const x = 245 + index * 53;
            if (x > 1208) continue;
            const y = 580 + Math.sin(index * .35) * 11;
            this.ellipse(x, y, 4 + beatPulse * 1.5, 4 + beatPulse * 1.5, index % 2 ? '#e895a0' : '#e5af42', INK, 1.5);
        }
        // 左右唱片音箱使用相同实体风格，避免角色看起来悬空。
        for (const x of [183, 1257]) {
            if (view.mode === 'menu' && x === 183) continue;
            const tilt = x < 720 ? -.07 : .07;
            context.save(); context.translate(x, 578); context.rotate(tilt);
            this.roundedRect(-49, -81, 98, 116, 12, palette.dark, INK, 3);
            this.ellipse(0, -30, 30 + beatPulse * 2, 30 + beatPulse * 2, '#2e3d37', INK, 2);
            this.ellipse(0, -30, 14 + beatPulse * 2, 14 + beatPulse * 2, palette.accent, INK, 2);
            this.ellipse(-21, -62, 5, 5, palette.sun, INK, 1.5);
            this.line([[-28, 17], [28, 17]], CREAM, 2);
            context.restore();
        }
        if (view.effects !== false && view.combo >= 8) {
            for (let index = 0; index < 16; index++) {
                const cycle = (time / 8 + index * .125) % 1;
                const x = 235 + ((index * 137) % 1000) + this.beatMotion.sway * 8;
                const y = 180 + cycle * 450;
                context.globalAlpha = Math.sin(cycle * Math.PI) * .8;
                context.save(); context.translate(x, y); context.rotate(this.beatMotion.sway * .2 + index);
                context.fillStyle = [palette.sun, palette.accent, '#e895a0', CREAM][index % 4];
                context.fillRect(-4, -9, 8, 18); context.restore();
                context.globalAlpha = 1;
            }
        }
        if(this._sectionIndex===5){
            this.roundedRect(235,612,970*(view.finaleProgress||0),4,2,palette.accent);
        }
    }

    drawCharacters(palette, time, beatPulse, view) {
        const context = this.context;
        const isMenu = view.mode === 'menu';
        CHARACTER_LIST.forEach((baseCharacter, index) => {
            const character = index === 2 ? {...getCharacter(view.characterId),syllable:'喂'} : baseCharacter;
            const state = view.characters?.[index] || {};
            const x = isMenu ? 650 + index * 235 : 400 + index * 320;
            const jumpHeight = Number.isFinite(state.jumpHeight) ? state.jumpHeight : clamp(state.jump || 0) * 80;
            const jump = clamp(jumpHeight / 80);
            const isTalking = state.talk > 0;
            const isStunned = state.stun > 0 && !state.glasses;
            const groundY = 538;
            const animationName = isStunned ? 'stun' : (isTalking ? 'talk' : 'idle');
            const manifest = this.assets.manifest?.[character.id] || this.assets.manifest?.characters?.[index] || {};
            const animation = manifest[animationName] || manifest.animations?.[animationName] || manifest.idle;
            this.ellipse(x, groundY + 1, 75 - jump * 19, 14 - jump * 3, '#cdb77d');
            // 角色背后的纸片色盘与发声光圈。
            context.globalAlpha = isMenu ? .33 : .18;
            this.ellipse(x, 402, 130 + beatPulse * 3, 130 + beatPulse * 3, character.soft);
            context.globalAlpha = 1;
            if ((isTalking || jump > .05) && view.effects !== false) {
                context.globalAlpha = clamp((state.talk || jump) * .6);
                context.beginPath(); context.ellipse(x, groundY, 91 + (1 - jump) * 26, 21 + (1 - jump) * 6, 0, 0, TAU);
                context.strokeStyle = character.color; context.lineWidth = 3; context.stroke(); context.globalAlpha = 1;
                for (let rayIndex = 0; rayIndex < 5; rayIndex++) {
                    const angle = -.9 * Math.PI + rayIndex * Math.PI / 5;
                    this.line([[x + Math.cos(angle) * 139, 397 + Math.sin(angle) * 134 - jump * 30], [x + Math.cos(angle) * 153, 397 + Math.sin(angle) * 148 - jump * 30]], character.color, 3);
                }
            }
            const bob = -beatPulse * 4;
            if (animation) {
                const image = this.assets.images?.[animation.file] || this.assets.images?.[animation.path];
                if (image?.complete || image?.width) {
                    const frameCount = animation.frames || animation.frameCount || 1;
                    const duration = animation.duration || frameCount / (animation.fps || 8);
                    const phase = isTalking ? state.talkPhase || 0 : view.reducedMotion ? 0 : (Math.max(0,view.beat || 0)%4)/4;
                    const frame = isStunned ? 0 : Math.min(frameCount-1,Math.floor(phase*frameCount));
                    const frameWidth = animation.frameWidth || 320, frameHeight = animation.frameHeight || 320;
                    const columns = animation.columns || Math.max(1, Math.floor(image.width / frameWidth));
                    const scale = isMenu ? .89 : 1.04;
                    const anchor = animation.anchor || manifest.anchor || [160, 282];
                    context.save();
                    context.translate(x,groundY-jumpHeight+bob);
                    context.rotate(this.beatMotion.sway*.018);
                    context.scale(1+beatPulse*.012,1-beatPulse*.014);
                    context.drawImage(image, (frame % columns) * frameWidth, Math.floor(frame / columns) * frameHeight, frameWidth, frameHeight,
                        -anchor[0]*scale,-anchor[1]*scale,frameWidth*scale,frameHeight*scale);
                    if (character.id === 'darkSheep' || state.sideEye) {
                        context.save();
                        context.translate(-anchor[0]*scale,-anchor[1]*scale);
                        context.scale(scale,scale);
                        if (character.id === 'darkSheep') this.drawGlasses(manifest,animation,frame,view);
                        else this.drawSideEyes(animation,frame);
                        context.restore();
                    }
                    context.restore();
                }
            }
            // 名牌与气泡跟随实体坐标，避免骨骼动画带来的文字抖动。
            const nameFont = view.isCompact ? 26 : 20;
            const nameWidth = index === 2 ? Math.max(view.isCompact?178:162,character.name.length*nameFont+82) : view.isCompact?170:150;
            context.save(); context.translate(x, 603); context.rotate(index === 0 ? -.025 : index === 2 ? .025 : 0);
            this.roundedRect(-nameWidth / 2 + 3, -22 + 4, nameWidth, 43, 8, INK);
            this.roundedRect(-nameWidth / 2, -22, nameWidth, 43, 8, index === 2 ? '#ffe08b' : CREAM, INK, 2.5);
            this.text(character.name, index === 2 ? (view.isCompact?-26:-18) : 0, 0, nameFont, INK, 800);
            if (index === 2) {
                const badgeX=nameWidth/2-57;
                this.roundedRect(badgeX, -14, 47, 28, 5, INK);
                this.text('你', badgeX+23, 0, view.isCompact?22:17, CREAM, 700);
            }
            context.restore();
            if (isTalking || isMenu) this.drawSpeech(x, (isMenu ? 302 : 244) - jumpHeight * .42, state.syllable || character.syllable, character.color, isTalking ? 1.08 : 1, isMenu);
            if (isStunned) {
                const orbit = view.reducedMotion ? 0 : time * TAU / 2;
                for (let starIndex = 0; starIndex < 3; starIndex++) {
                    const angle = orbit + starIndex * TAU / 3;
                    this.star(x + Math.cos(angle) * 61, 284 + Math.sin(angle) * 15, 12, '#f4c85d', angle, 5, .45);
                }
            }
        });
    }

    /** 失误时两位领唱看向右侧玩家，眼白覆盖原眼位，跟随同帧的头部变形。 */
    drawSideEyes(animation,frame) {
        const context = this.context;
        context.save();
        if (animation.accessoryTransforms?.[frame]) context.transform(...animation.accessoryTransforms[frame]);
        for (const [x,y,width,height,rotation] of [[104,154,25,23,-.42],[165,144,29,26,-.33]]) {
            context.save(); context.translate(x,y); context.rotate(rotation);
            this.ellipse(0,0,width,height,'#fffefb','#1b2020',1.7);
            this.ellipse(width*.69,3,10,9,'#101d1c');
            this.ellipse(width*.69+2,0,2,2,'#abc3c0');
            context.restore();
        }
        context.restore();
    }

    /** 镜片使用独立透明图层，在同一个头部变换内滑动与旋转，镜腿始终朝耳侧。 */
    drawGlasses(manifest, animation, frame, view) {
        const accessory = manifest.glasses;
        const image = this.assets.images?.[accessory?.file];
        if (!accessory || !image) return;
        const amount = getGlassesAmount('darkSheep',view.songTime ?? -1,view.reducedMotion);
        const rest = accessory.restPose, worn = accessory.wornPose;
        const interpolate = key => rest[key] + (worn[key] - rest[key]) * amount;
        const context = this.context;
        context.save();
        const headTransform = animation.accessoryTransforms?.[frame];
        if (headTransform) context.transform(...headTransform);
        const transition = getGlassesTransition(view.songTime ?? -1);
        if (transition !== null && view.effects !== false) {
            for (let index=0;index<14;index++) {
                const angle=index*2.39996;
                const radius=25+transition*(28+index%4*8);
                const centerX=accessory.restPose.x-38;
                const centerY=accessory.restPose.y-14;
                const alpha=Math.sin(Math.PI*transition)*.95;
                const x=centerX+Math.cos(angle)*radius,y=centerY+Math.sin(angle)*radius-20*transition;
                const size=(2+index%3)*(1-transition*.55);
                context.globalAlpha=alpha*.24;
                this.ellipse(x,y,size*2.8,size*2.8,'#2e9bff');
                context.globalAlpha=alpha;
                this.ellipse(x,y,size,size,index%2?'#b4f4ff':'#4aafff');
                if(index%3===0){this.line([[x-size*1.8,y],[x+size*1.8,y]],'#c4f8ff',1.3);this.line([[x,y-size*1.8],[x,y+size*1.8]],'#c4f8ff',1.3);}
            }
            context.globalAlpha=1;
        }
        context.translate(interpolate('x'),interpolate('y'));
        context.rotate(interpolate('angle'));
        context.scale(accessory.scale,accessory.scale);
        context.drawImage(image,-accessory.pivot[0],-accessory.pivot[1]);
        context.restore();
    }

    drawSpeech(x, y, syllable, color, scale = 1, isMenu = false) {
        const context = this.context;
        context.save(); context.translate(x, y); context.scale(scale, scale); context.rotate(isMenu ? -.045 : .025);
        this.roundedRect(-35 + 3, -34 + 4, 70, 64, 17, INK);
        this.roundedRect(-35, -34, 70, 64, 17, CREAM, INK, 2.5);
        this.line([[1, 30], [12, 42], [13, 30]], INK, 2.5, true, CREAM);
        this.text(syllable, 0, -1, 34, color, 900);
        context.restore();
    }

    drawTimeline(view, palette, beatPulse) {
        const context = this.context;
        const beat = view.beat || 0;
        const hitX = 720, laneY = 738, pixelsPerBeat = 112;
        this.roundedRect(218, 683, 1004, 106, 23, '#252b29');
        this.roundedRect(213, 677, 1004, 106, 23, CREAM, INK, 3);
        this.text('时间线', 282, 704, view.isCompact?21:12, '#647066', 700);
        this.line([[250, laneY], [1183, laneY]], '#d7d5bd', 3);
        context.save(); context.beginPath(); context.rect(244, 712, 944, 61); context.clip();
        for (let tick = Math.floor(beat) - 5; tick < beat + 6; tick++) {
            const x = hitX + (tick - beat) * pixelsPerBeat;
            this.line([[x, laneY - 6], [x, laneY + 6]], '#c9cdb9', 2);
        }
        for (const note of view.notes || []) {
            const distance = note.beat - beat;
            if (distance < -4.5 || distance > 4.5) continue;
            const actor = note.actor ?? 2;
            const character = CHARACTER_LIST[actor] || CHARACTER_LIST[2];
            const x = hitX + distance * pixelsPerBeat;
            const isPlayer = actor === 2;
            const radius = isPlayer ? 24 : 19;
            const fill = note.forgiven ? '#bfe3e6' : note.missed ? '#d8d8cf' : note.hit ? '#92b99b' : character.soft;
            const alpha = note.forgiven ? .8 : note.hit ? .35 : note.missed ? .45 : 1;
            context.globalAlpha = alpha;
            this.ellipse(x + 1.5, laneY + 3, radius, radius, INK);
            this.ellipse(x, laneY, radius, radius, fill, INK, isPlayer ? 2.5 : 2);
            this.text(note.syllable || character.syllable, x, laneY, view.isCompact ? 25 : isPlayer ? 23 : 18, note.missed ? '#7c8278' : INK, 800);
            if (isPlayer && !note.hit && !note.missed) {
                this.line([[x - 4, laneY - 34], [x, laneY - 29], [x + 4, laneY - 34]], character.color, 2);
            }
            context.globalAlpha = 1;
        }
        context.restore();
        // 黑色括号标出唯一判定位置，让提示不会随背景颜色改变。
        this.line([[hitX - 32, laneY - 27], [hitX - 32, laneY - 33], [hitX + 32, laneY - 33], [hitX + 32, laneY - 27]], INK, 3);
        this.line([[hitX - 32, laneY + 27], [hitX - 32, laneY + 32], [hitX + 32, laneY + 32], [hitX + 32, laneY + 27]], INK, 3);
        this.ellipse(hitX, laneY + 43, 3 + beatPulse * 1.5, 3 + beatPulse * 1.5, '#d09a32');
    }

    drawFeedback(view) {
        const feedback = view.feedback;
        if (!feedback?.text || feedback.age > 1.2 || view.mode !== 'playing') return;
        const context = this.context;
        const age = feedback.age || 0;
        const fade = clamp(1 - (age - .65) / .45);
        const isMiss = feedback.kind === 'miss' || feedback.kind === 'stray';
        const isPerfect = feedback.kind === 'perfect';
        const textWidth = Math.max(156, feedback.text.length * 27 + 40);
        context.save(); context.translate(1040, 651 - age * 4); context.rotate(isMiss ? -.035 : .035);
        context.globalAlpha = fade;
        this.roundedRect(-textWidth / 2 + 3, -23 + 4, textWidth, 47, 10, INK);
        this.roundedRect(-textWidth / 2, -23, textWidth, 47, 10, isMiss ? '#f3c9bb' : isPerfect ? '#ffe08b' : '#d8edc8', INK, 2.5);
        this.text(feedback.text, 0, 1, view.isCompact?26:22, INK, 800);
        context.restore();
    }
}
