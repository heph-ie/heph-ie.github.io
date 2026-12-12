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

const dataset = '--bind artifact:me/data@v1:/data:ro';
const model = '--bind artifact:me/model@v1:/model:ro';

// Each command is an array of shell lines. The demo clock selects a line of commentary.
export const workloads = [
  {
    id: 'devpods',
    name: 'DevPods',
    headline: 'Interactive development',
    detail: 'Sync local changes to a DevPod and build, test and debug your code in the same cluster environment.',
    commands: [['heph dev create studio', dataset, '--on-idle stop'], ['heph sync studio . --watch']],
    cues: [
      [0, 0, 'Mounting data@v1'],
      [0.17, 1, 'Syncing edits to studio'],
      [0.81, 1, 'Stopping the idle workspace'],
    ],
  },
  {
    id: 'jobs',
    name: 'Jobs',
    headline: 'Batch and distributed jobs',
    detail: 'Run batch jobs on a single node or distribute work across multiple nodes. Workers can share datasets and save checkpoints for later runs.',
    commands: [
      ['heph artifact create model --type model'],
      [
        'heph run --replicas 2 --flavor gpu-1x',
        dataset,
        '--bind artifact:me/model@v1:/model:rw',
        '-- torchrun train.py',
      ],
    ],
    cues: [
      [0, 0, 'Preparing model@v1'],
      [0.08, 1, 'Mounting the shared dataset'],
      [0.24, 1, 'Running distributed training'],
      [0.64, 1, 'Writing the checkpoint'],
      [0.88, 1, 'Saved model@v1'],
    ],
  },
  {
    id: 'workflows',
    name: 'Workflows',
    headline: 'Workflow orchestration',
    detail: 'Define dependencies between tasks and run independent steps in parallel. For example, run multiple trials with different hyperparameters, then compare their results to select the best model.',
    commands: [['heph workflow submit', '--manifest search.yaml', dataset]],
    cues: [
      [0, 0, 'Sharing a dataset across trials'],
      [0.2, 0, 'Running trials in parallel'],
      [0.53, 0, 'Waiting for all trials to finish'],
      [0.66, 0, 'Comparing validation accuracy'],
      [0.83, 0, 'Selected the model with the highest validation accuracy'],
    ],
  },
  {
    id: 'artifacts',
    name: 'Artifacts',
    headline: 'Warehouse for artifacts version control',
    detail: 'Version datasets and models so DevPods, Jobs and Workflows can reuse them. Pin a specific version to keep running tasks on the same inputs when a new version becomes available.',
    commands: [
      ['heph artifact save "$BEST_JOB_UID"', '--name model --type model'],
      ['heph dev create review', model],
      ['heph run', model, '-- python predict.py'],
      ['heph artifact save "$NEXT_BEST_JOB_UID"', '--name model --type model'],
    ],
    cues: [
      [0, 0, 'Saving the winning trial as model@v1'],
      [0.22, 1, 'Mounting model@v1 in the review DevPod'],
      [0.4, 2, 'Reusing model@v1 for batch predictions'],
      [0.6, 3, 'Saving the next winner as model@v2'],
      [0.82, 3, 'Running tasks stay on model@v1'],
    ],
  },
] as const;
