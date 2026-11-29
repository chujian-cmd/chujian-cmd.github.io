/** 用户提供的八种完整字音，不通过播放速率改变长短拍或音高。 */
export const VOICE_SAMPLE_IDS = ['A1','A2','A3','U1','U2','U3','V1','V3'];

/** 逗号重置句首；句号结束整组，只有整组末尾的短喂才使用V3。 */
export function assignVoiceSamples(noteList)
{
    return noteList.map((note,index)=>{
        const isPhraseStart=index===0 || noteList[index-1].phraseIndex!==note.phraseIndex;
        const isGroupEnd=index===noteList.length-1 || noteList[index+1].groupId!==note.groupId;
        let voiceSample;
        if(note.actor===2)voiceSample=note.durationBeats>=2 || isGroupEnd?'V3':'V1';
        else voiceSample='AU'[note.actor]+(note.durationBeats>=2?'3':isPhraseStart?'1':'2');
        return {...note,voiceSample,voiceDurationBeats:voiceSample.endsWith('3')?2:1};
    });
}
