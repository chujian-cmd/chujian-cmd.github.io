import { getCharacter } from './characters.f1ec86c436.js';

/** 标题入口使用独立关联视频；留空时沿用已有投币/点赞视频配置。 */
export function getRelatedVideoBvid(config={})
{
    const bvid=config.relatedVideoBvid || config.coinVideoBvid || config.likeVideoBvid || '';
    return /^BV[0-9A-Za-z]+$/.test(bvid)?bvid:'';
}

/** 只在玩家点击验证时读取关系；不代替玩家点赞、投币或关注，不保存跨账号解锁状态。 */
export class CharacterUnlocks
{
    constructor(config = {}, sdk = null)
    {
        this.config = config;
        this.sdk = sdk;
        this.hasLiked = false;
        this.hasCoin = false;
        this.isFollowing = false;
    }

    canSelect(id)
    {
        if (this.config.testUnlockAll === true) return true;
        const unlock = getCharacter(id).unlock;
        return unlock === 'default' || (unlock === 'like' && this.hasLiked) || (unlock === 'coin' && this.hasCoin) || (unlock === 'follow' && this.isFollowing);
    }

    async call(name, argument)
    {
        if (!this.sdk?.[name] || !this.sdk?.isSupport || !await this.sdk.isSupport(name)) throw new Error('请在B站Toy内验证点赞、投币和关注。');
        let timer;
        try
        {
            return await Promise.race([this.sdk[name](argument), new Promise((_,reject) =>
                { timer = setTimeout(() => reject(new Error('验证超时，请稍后重试。')),8000); })]);
        }
        finally { clearTimeout(timer); }
    }

    async verify()
    {
        if (this.config.testUnlockAll === true) return '角色已全部解锁。';
        this.hasLiked = false;
        this.hasCoin = false;
        this.isFollowing = false;
        const messageList = [];
        const likeBvid=this.config.likeVideoBvid || '';
        const coinBvid=this.config.coinVideoBvid || likeBvid;
        const isValidBvid=bvid=>/^BV[0-9A-Za-z]+$/.test(bvid);
        // 同一个视频的点赞、投币只查一次；独立投币视频也并入同一批请求。
        const videoList=[...new Set([likeBvid,coinBvid].filter(isValidBvid))].map(bvid=>({bvid}));
        const resultList = await Promise.allSettled([
            videoList.length ? this.call('getVideoUserActions',{videos:videoList})
                : Promise.reject(new Error('发布者尚未设置解锁视频。')),
            this.call('getAuthorRelation')
        ]);
        const actions=resultList[0];
        const itemList=actions.status==='fulfilled' && Array.isArray(actions.value?.items)?actions.value.items:[];
        const findVideo=bvid=>itemList.find(item=>item?.status==='ok' && (item.bvid===bvid || item.ref?.bvid===bvid));
        if (!isValidBvid(likeBvid)) messageList.push('发布者尚未设置点赞解锁视频。');
        else if (actions.status === 'fulfilled')
        {
            this.hasLiked = findVideo(likeBvid)?.liked === true;
            messageList.push(this.hasLiked ? '头羊已解锁' : '暂未确认点赞');
        }
        else messageList.push(actions.reason.message);
        if (!isValidBvid(coinBvid)) messageList.push('发布者尚未设置投币解锁视频。');
        else if (actions.status === 'fulfilled')
        {
            const coinCount=findVideo(coinBvid)?.coinCount;
            this.hasCoin=Number.isInteger(coinCount) && coinCount>0;
            messageList.push(this.hasCoin ? '深蓝头羊已解锁' : '暂未确认投币');
        }
        else if (!messageList.includes(actions.reason.message)) messageList.push(actions.reason.message);
        if (resultList[1].status === 'fulfilled')
        {
            this.isFollowing = resultList[1].value?.status === 'ok' && resultList[1].value?.data?.isFollowing === true;
            messageList.push(this.isFollowing ? '淡蓝头羊已解锁' : '暂未确认关注');
        }
        else messageList.push(resultList[1].reason.message);
        return messageList.join('；');
    }
}
