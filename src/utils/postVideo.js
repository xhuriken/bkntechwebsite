const VIDEO_FILE = /\.(mp4|webm)(\?.*)?$/i;

export const isVideoFile = (url) => VIDEO_FILE.test(url || '');

/** Courte vidéo d'un projet : premier emplacement vidéo hébergé chez nous. L'image principale reste affichée. */
export function getPostVideo(post) {
  if (post?.mediaType === 'video' || !Array.isArray(post?.slots)) return null;
  return post.slots.find((slot) => slot.type === 'video' && isVideoFile(slot.url))?.url || null;
}
