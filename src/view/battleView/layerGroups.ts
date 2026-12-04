// The battle view's layers in a few named groups, each drawn in the order given and the groups
// one after another: the same stack as one long list, with names to find a layer by. None of them
// takes a touch: the view itself does, by its own hit area, so a pointer never tests their shapes.

import { Container } from 'pixi.js';

/** A group of layers named `label`, drawn in the order given, that no pointer looks into. */
export function layerGroup(label: string, ...layers: Container[]): Container {
  const g = new Container();
  g.label = label;
  g.eventMode = 'none';
  g.interactiveChildren = false;
  g.addChild(...layers);
  return g;
}
