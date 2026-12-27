// Grade comes from the reward, not the actor. A road shard can have a different grade.
export function gradeTag(rank?: string) {
  if (!rank || !['R', 'SR', 'SSR', 'UR'].includes(rank)) return { visible: false }
  return { visible: true, src: 'assets/b-quality-' + rank.toLowerCase() + '.webp' }
}
