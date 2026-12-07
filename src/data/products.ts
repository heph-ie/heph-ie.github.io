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
    tagline: 'Agentic IaC for training, workspaces, and pipelines',
    featured: true,
    motif: 'hephaestus',
    command: 'heph run -- python train.py',
    repoUrl: 'https://github.com/heph-ie',
  },
  {
    id: 'workbench',
    name: 'Workbench',
    tagline: 'Bring your own agent (BYOA), backed by cluster compute',
    featured: false,
    motif: 'workbench',
  },
  {
    id: 'evaluation',
    name: 'Evaluation',
    tagline: 'Compare runs automatically and keep the best',
    featured: false,
    motif: 'eval',
  },
  {
    id: 'sandboxes',
    name: 'Sandboxes',
    tagline: 'On-demand isolated environments that stop when idle',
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
