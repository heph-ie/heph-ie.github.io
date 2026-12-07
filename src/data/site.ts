export const navLinks = [
  { label: 'Vision', href: '#vision' },
  { label: 'Machines', href: '#machines' },
  { label: 'Blueprint', href: '#blueprint' },
  { label: 'Suite', href: '#suite' },
] as const;

export const eras = [
  { id: 'metal', year: '1990s', title: 'Human to Server' },
  { id: 'cloud', year: '2010s', title: 'Human to Container' },
  { id: 'forge', year: 'Now', title: 'Agents to Forge' },
] as const;

export const blueprintLayers = [
  { id: 'clients', name: 'Agents & Humans', cue: 'MCP · CLI · Git' },
  { id: 'control', name: 'Control Plane', cue: 'Sealed · Metered' },
  { id: 'silicon', name: 'Elastic Silicon', cue: 'Slices · Forge' },
  { id: 'memory', name: 'Shared Memory', cue: 'Warm artifacts' },
] as const;
