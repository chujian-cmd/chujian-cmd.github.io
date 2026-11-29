/** 全舞台共用的拍点脉冲；每拍回弹，左右摆动以两拍为周期。 */
export function getBeatMotion(beat)
{
    const position = Math.max(0,beat);
    const phase = position % 1;
    const pulse = Math.pow(1-phase,3);
    return {phase,pulse,sway:(Math.floor(position)%2 ? -1 : 1)*pulse};
}

/** 标题四拍依次点头，第四拍三人一起回弹；和标题鼓点使用同一拍数。 */
export function getTitleCharacterMotion(beat,actor)
{
    const pulse=getBeatMotion(beat).pulse;
    const accent=Math.floor(Math.max(0,beat))%4;
    return {jumpHeight:(accent===actor?11:accent===3?6:0)*pulse,talk:0,stun:0,syllable:['哎','呦','喂'][actor]};
}

/** 按歌曲时钟计算连续跳跃；空中最多五次触发，落地后重新计数。 */
export class JumpMotion
{
    constructor() { this.reset(); }
    reset() { this.actorList = Array.from({ length: 3 }, () => ({ time: -100, height: 0, velocity: 0, count: 0 })); }

    sample(actor, time)
    {
        const state = this.actorList[actor];
        const elapsed = Math.max(0, time - state.time);
        return Math.max(0, state.height + state.velocity * elapsed - 250 * elapsed * elapsed);
    }

    trigger(actor, time, jumpHeight = 64)
    {
        const state = this.actorList[actor];
        const currentHeight = this.sample(actor, time);
        const count = currentHeight < 0.5 ? 0 : state.count;
        if (count >= 5) return false;
        state.count = count + 1;
        state.height = currentHeight;
        state.time = time;
        const targetHeight = Math.min(170, Math.max(currentHeight + jumpHeight * 0.45,
            jumpHeight * (1 + count * 0.18)));
        state.velocity = Math.sqrt(Math.max(0, 1000 * (targetHeight - currentHeight)));
        return true;
    }
}
