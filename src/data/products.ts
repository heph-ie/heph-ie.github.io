export type ProductMotif = 'hephaestus' | 'workbench' | 'eval' | 'sandboxes' | 'serving';

export interface ProductEntry {
  id: string;
  name: string;
  tagline: string;
  featured: boolean;
  motif: ProductMotif;
  command?: string;
  repoUrl?: string;
}

/**
 * Multi-product registry for heph.ie.
 * Add new Heph tools here to expand the Suite section automatically.
 */
export const products: ProductEntry[] = [
  {
    id: 'hephaestus',
    name: 'Hephaestus',
    tagline: 'Isolated GPU runs, workspaces, and pipelines from a local diff',
    featured: true,
    motif: 'hephaestus',
    command: 'heph run --dirty -- train.py',
    repoUrl: 'https://github.com/heph-ie',
  },
  {
    id: 'workbench',
    name: 'Workbench',
    tagline: 'Shared command surface for teams and agents',
    featured: false,
    motif: 'workbench',
  },
  {
    id: 'eval-loop',
    name: 'Eval Loop',
    tagline: 'Parallel ablations, benchmarks, and artifact promotion',
    featured: false,
    motif: 'eval',
  },
  {
    id: 'sandboxes',
    name: 'Sandboxes',
    tagline: 'Ephemeral environments with strict boundaries',
    featured: false,
    motif: 'sandboxes',
  },
  {
    id: 'serving',
    name: 'Serving',
    tagline: 'Versioned model weights to live endpoints',
    featured: false,
    motif: 'serving',
  },
];
