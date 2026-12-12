export type Target =
  | { kind: 'atLeast'; amount: number }
  | { kind: 'atMost'; amount: number }
  | { kind: 'between'; min: number; max: number }

export function scaleTarget(target: Target, factor: number): Target {
  switch (target.kind) {
    case 'atLeast':
    case 'atMost':
      return { ...target, amount: target.amount * factor }
    case 'between':
      return { ...target, min: target.min * factor, max: target.max * factor }
  }
}
