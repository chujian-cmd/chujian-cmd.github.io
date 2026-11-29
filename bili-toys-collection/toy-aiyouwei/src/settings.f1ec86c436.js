/** 默认音量与旧预设迁移只维护一处，已选的其他自定义数值继续保留。 */
export const DEFAULT_DRUM_VOLUME = 50;
export const AUDIO_SETTINGS_REVISION = '4.6.1';

export function getInitialDrumVolume(saved = {})
{
    const previousVolume = saved.settings?.drumVolume;
    if (previousVolume === undefined) return DEFAULT_DRUM_VOLUME;
    if (saved.audioRevision !== AUDIO_SETTINGS_REVISION && [20, 85].includes(previousVolume))
        return DEFAULT_DRUM_VOLUME;
    return previousVolume;
}
