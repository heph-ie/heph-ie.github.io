export const flagship = {
  installCommand: 'curl -fsSL https://www.heph.ie/install | sudo bash',
  repoUrl: 'https://github.com/heph-ie',
};

export const systemSteps = [
  {
    id: 'submit',
    name: 'Connect your coding agent',
    tagline: 'Use the MCP server to submit workloads from your current project and follow their progress in your agent.',
  },
  {
    id: 'compute',
    name: 'Schedule workloads',
    tagline: 'Specify the resources your workload needs. Hephaestus finds available nodes that meet those requirements.',
  },
  {
    id: 'artifacts',
    name: 'Reuse artifacts',
    tagline: 'Save datasets and models as versioned artifacts. Other workloads can mount the same version read-only.',
  },
] as const;

// Start fractions share the illustration clock. The last step is the result.
export const workloads = [
  {
    id: 'devpods',
    name: 'DevPods',
    headline: 'Interactive development',
    detail: 'Sync local changes to a DevPod and build, test and debug your code in the same cluster environment.',
    stages: [
      [0, 'Mount the dataset'],
      [0.17, 'Sync local edits'],
      [0.5, 'Review remote feedback'],
      [0.81, 'Stop the idle workspace'],
      [0.92, 'Workspace stopped'],
    ],
  },
  {
    id: 'jobs',
    name: 'Jobs',
    headline: 'Batch and distributed jobs',
    detail: 'Run batch jobs on a single node or distribute work across multiple nodes. Workers can share datasets and save checkpoints for later runs.',
    stages: [
      [0, 'Allocate workers'],
      [0.08, 'Mount the shared dataset'],
      [0.24, 'Run distributed training'],
      [0.64, 'Write the checkpoint'],
      [0.88, 'Checkpoint saved'],
    ],
  },
  {
    id: 'workflows',
    name: 'Workflows',
    headline: 'Workflow orchestration',
    detail: 'Connect tasks in a dependency graph. Independent steps run in parallel, and each downstream task starts when its inputs are ready.',
    stages: [
      [0, 'Collect incoming data'],
      [0.18, 'Preprocess features and validate data in parallel'],
      [0.46, 'Check inputs before training'],
      [0.58, 'Update the model with online training'],
      [0.86, 'model.pth ready'],
    ],
  },
  {
    id: 'artifacts',
    name: 'Artifacts',
    headline: 'Warehouse for artifacts version control',
    detail: 'Save model checkpoints as versioned artifacts. A serving job, your coding agent and your laptop can all use the same version.',
    stages: [
      [0, 'Save model.pth to shared storage'],
      [0.22, 'Register model@v1'],
      [0.32, 'Load model@v1 on the serving node'],
      [0.54, 'Return the checkpoint to the agent and laptop'],
      [0.84, 'Model deployed and shared'],
    ],
  },
] as const;
