/* WAZAの手を撮った向きの一覧。撮影（scripts/render-waza）と表示（HandsView）で同じ値を使う */

/** 原点を通り視線に直交する面で、映像に写っている範囲（m） */
export const RECT = { x0: -0.2432, x1: 0.2432, y0: -0.1706, y1: 0.1334 }
/** 撮ったときの、原点からの距離（m） */
export const SHOT_DIST = 0.7

/** 自動で回る映像。映像2周ぶんの時間で1回転する */
export const ORBIT = { az0: 0.35, el: 0.28, loops: 2 }

export interface Tile {
  az: number
  el: number
}

const AROUND = 27
/** 横に回した27方向、スマホA、スマホB、真上の順 */
export const TILES: Tile[] = [
  ...Array.from({ length: AROUND }, (_, i) => ({ az: (Math.PI * 2 * i) / AROUND, el: ORBIT.el })),
  { az: Math.atan2(0.7745, 0.5048), el: Math.asin(0.3812) },
  { az: Math.atan2(-0.7953, 0.2485), el: Math.asin(0.5529) },
  { az: 0, el: 1.45 },
]
export const TILE_OF = { A: AROUND, B: AROUND + 1, top: AROUND + 2 }
/** 全方向を並べた映像の、横の枚数 */
export const COLS = 6
