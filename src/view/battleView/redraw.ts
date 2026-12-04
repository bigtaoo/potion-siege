// Shapes drawn again only when what they show changes: rebuilding a Graphics every frame costs
// the CPU its tessellation and upload even when it comes out the same.

/** The values a drawing was last made from: `changed` says whether a new set differs. */
export class DrawnFrom {
  private readonly last = [NaN, NaN, NaN, NaN, NaN, NaN, NaN, NaN];

  /** Whether any of the values differs from the last call's (all differ on the first, and after
   *  `forget`); remembers them. Unused trailing values stay 0. */
  changed(a: number, b = 0, c = 0, d = 0, e = 0, f = 0, g = 0, h = 0): boolean {
    const l = this.last;
    if (l[0] === a && l[1] === b && l[2] === c && l[3] === d && l[4] === e && l[5] === f && l[6] === g && l[7] === h) return false;
    l[0] = a;
    l[1] = b;
    l[2] = c;
    l[3] = d;
    l[4] = e;
    l[5] = f;
    l[6] = g;
    l[7] = h;
    return true;
  }

  /** The next `changed` says yes whatever it is given. */
  forget(): void {
    this.last[0] = NaN;
  }
}

/** 1 for true, 0 for false: a flag among the values of `changed`. */
export const bit = (v: boolean): number => (v ? 1 : 0);
