import { LEVEL_PATTERNS } from './level-patterns.f1ec86c436.js';
import { buildPatternChart } from './level-one.f1ec86c436.js';
import { BEAT_DURATION, ANNOUNCEMENT_LENGTH } from './tempo.f1ec86c436.js';
export { BPM, BEAT_DURATION } from './tempo.f1ec86c436.js';

const levelOneChart = buildPatternChart();
export const TOTAL_BEATS = levelOneChart.totalBeats;
export const SONG_DURATION = TOTAL_BEATS * BEAT_DURATION;

export const LEVEL_LIST = [
    { id: 1, title: '哎哎哎', music: 'level-1.mp3', duration: SONG_DURATION, totalBeats: TOTAL_BEATS },
    { id: 2, title: '呦呦呦', music: 'level-2.mp3' },
    { id: 3, title: '喂喂喂', music: 'level-3.mp3' }
];

// 三关共享同一解析器，保留所有空拍、交替口令和没有 A 的短句。
export function createLevelChart(levelId = 1)
{
    const level = LEVEL_LIST.find(item => item.id === Number(levelId)) || LEVEL_LIST[0];
    return {...level,...buildPatternChart(LEVEL_PATTERNS[level.id-1])};
}

for (const level of LEVEL_LIST) Object.assign(level, (({duration,totalBeats})=>({duration,totalBeats}))(createLevelChart(level.id)));

export function getAnnouncement(chart, beat)
{
    return chart.announcements.find(item => beat >= item.beat && beat < item.beat + ANNOUNCEMENT_LENGTH) || null;
}

export function getPreview(chart, beat)
{
    return chart.groups.find(group => beat >= group.previewStartBeat && beat < group.startBeat) || null;
}

export const CHART = createLevelChart(1).notes;
export const createChart = (levelId = 1) => createLevelChart(levelId).notes;
