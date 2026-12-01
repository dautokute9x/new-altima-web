// Every absolute / cross-site URL goes through here (ruling R1). Task 9 reconfigures it for the static demo.
let bases = { corpBase: '', careerBase: '' };
export function configureUrls({ corpBase, careerBase }) { bases = { corpBase, careerBase }; }
export const corpUrl = (path = '/') => bases.corpBase + path;
export const careerUrl = (path = '/') => bases.careerBase + path;
