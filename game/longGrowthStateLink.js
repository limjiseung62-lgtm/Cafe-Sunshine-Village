/** One shared weak store, independent of UI/bootstrap/network imports. */
export const longGrowthStates = new WeakMap();
export const longStateFor = game => longGrowthStates.get(game);
