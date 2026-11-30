// Interactive code of each game, keyed by the name of its folder in games/.
// A game module exports mount(play, live, tracking): it draws the Play panel and, when given, the two side panels.
export const loaders: Record<string, () => Promise<{ mount: (play: HTMLElement, live?: HTMLElement | null, tracking?: HTMLElement | null) => unknown }>> = {
  'next-card-betting': () => import('./next-card-betting'),
};
