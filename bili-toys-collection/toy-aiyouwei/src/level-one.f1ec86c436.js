import { BEAT_DURATION, ANNOUNCEMENT_STEP } from './tempo.f1ec86c436.js';

import { LEVEL_PATTERNS } from './level-patterns.f1ec86c436.js';
import { assignVoiceSamples } from './voice-samples.f1ec86c436.js';
export const LEVEL_ONE_PATTERN = LEVEL_PATTERNS[0];

/** 保留交替口令和空拍，不把 AUAUAUV 错排成 AAAUUUV。 */
export function parsePatternPhrase(text)
{
    const noteList = [];
    let hasRest = false;
    for (const character of text.trimStart())
    {
        if (character === ' ') { if (noteList.length) hasRest = true; continue; }
        const actor = 'AUV'.indexOf(character);
        if (actor < 0) continue;
        const beat = noteList.length ? noteList.at(-1).beat + 1 + (hasRest ? 1 : 0) : 0;
        noteList.push({actor,beat});
        hasRest = false;
    }
    // 逗号前的空格也占一拍，因此最后一个字可能需要长音。
    return noteList.map((note,index) => ({...note,durationBeats:noteList[index+1] ? noteList[index+1].beat-note.beat : hasRest?2:1}));
}

export function buildPatternChart(pattern = LEVEL_ONE_PATTERN)
{
    const groups = [], phrases = [], notes = [], announcements = [];
    let cursor = 0;
    for (const groupText of pattern.split(/[.。]/).map(text => text.trim()).filter(Boolean))
    {
        const phraseTextList = groupText.split(/[,，]/).map(text => text.trimStart()).filter(text=>text.trim());
        const phraseNoteList = phraseTextList.map(parsePatternPhrase);
        let cueBeat = cursor;
        const group = {id:groups.length,previewStartBeat:cursor,counts:[],phraseList:[]};
        for (const [index,phraseNotes] of phraseNoteList.entries())
        {
            if (index) cueBeat += ANNOUNCEMENT_STEP;
            const count = phraseNotes.filter(note => note.actor === 2).length;
            group.counts.push(count);
            announcements.push({id:announcements.length,groupId:group.id,beat:cueBeat,count});
        }
        group.startBeat = Math.ceil(cueBeat + ANNOUNCEMENT_STEP - 1e-8);
        cursor = group.startBeat;
        for (const [index,phraseNotes] of phraseNoteList.entries())
        {
            const phrase = {id:phrases.length,groupId:group.id,source:phraseTextList[index],startBeat:cursor,
                aiCount:phraseNotes.filter(note=>note.actor===0).length,yoCount:phraseNotes.filter(note=>note.actor===1).length,
                playerCount:group.counts[index],playerStartBeat:cursor+phraseNotes.find(note=>note.actor===2).beat};
            for (const [noteIndex,note] of phraseNotes.entries())
            {
                notes.push({...note,id:notes.length,beat:cursor+note.beat,syllable:['哎','呦','喂'][note.actor],
                    phraseIndex:phrase.id,groupId:group.id,repeatIndex:noteIndex,repeatCount:group.counts[index]});
            }
            cursor += phraseNotes.at(-1).beat + phraseNotes.at(-1).durationBeats;
            phrase.endBeat = cursor;
            phrases.push(phrase); group.phraseList.push(phrase);
        }
        // 写在谱面里的最后一个V（含显式空拍）结束就预告下一组，不补额外等待。
        group.endBeat = cursor;
        cursor = group.endBeat;
        groups.push(group);
    }
    return {groups,phrases,notes:assignVoiceSamples(notes),announcements,totalBeats:cursor,duration:cursor*BEAT_DURATION};
}
