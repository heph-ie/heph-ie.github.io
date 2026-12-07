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
    tagline: 'Run training, workspaces, and pipelines on your own GPUs',
    featured: true,
    motif: 'hephaestus',
    command: 'heph run -- python train.py',
    repoUrl: 'https://github.com/heph-ie',
  },
  {
    id: 'workbench',
    name: 'Workbench',
    tagline: 'One place for teams and agents to run and review work',
    featured: false,
    motif: 'workbench',
  },
  {
    id: 'evaluation',
    name: 'Evaluation',
    tagline: 'Compare runs automatically and keep the best models',
    featured: false,
    motif: 'eval',
  },
  {
    id: 'sandboxes',
    name: 'Sandboxes',
    tagline: 'Isolated environments that start on demand and stop when idle',
    featured: false,
    motif: 'sandboxes',
  },
  {
    id: 'serving',
    name: 'Serving',
    tagline: 'Turn trained models into live API endpoints',
    featured: false,
    motif: 'serving',
  },
];
