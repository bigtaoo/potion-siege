// The battle view's layers in a few named groups, each drawn in the order given and the groups
// one after another: the same stack as one long list, with names to find a layer by.

import { Container } from 'pixi.js';

/** A group of layers named `label`, drawn in the order given. */
export function layerGroup(label: string, ...layers: Container[]): Container {
  const g = new Container();
  g.label = label;
  g.addChild(...layers);
  return g;
}
