export interface ProductEntry {
  id: string;
  name: string;
  tagline: string;
  featured: boolean;
  command?: string;
  repoUrl?: string;
}

/**
 * Multi-product registry for heph.ie.
 * Add new agent infrastructure tools here to expand the Suite section automatically.
 */
export const products: ProductEntry[] = [
  {
    id: 'hephaestus',
    name: 'Hephaestus',
    tagline: 'Agent-native silicon, forged from a diff',
    featured: true,
    command: 'heph run --dirty -- train.py',
    repoUrl: 'https://github.com/heph-ie',
  },
  {
    id: 'agent-runtime',
    name: 'Agent Runtime',
    tagline: 'Long-horizon execution',
    featured: false,
  },
  {
    id: 'forge-mesh',
    name: 'Forge Mesh',
    tagline: 'Multi-cluster coordination',
    featured: false,
  },
];
