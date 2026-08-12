import { conversationsApi } from '../../api/conversations.api';

export interface SafetyResult {
  risk: boolean;
  source: 'rule_engine' | 'bert' | 'none';
}

export interface SafetyNode {
  name: string;
  children?: SafetyNode[];
}

const FALLBACK_SAFETY_TREE: SafetyNode = {
  name: 'Safety',
  children: [
    {
      name: 'SUICIDE',
      children: [
        { name: 'kill myself' },
        { name: 'suicide' },
        { name: 'self-harm' },
        { name: 'hurt myself' },
        { name: 'end my life' },
        { name: 'انتحار' },
        { name: 'أقتل نفسي' },
        { name: 'أؤذي نفسي' },
        { name: 'أنهي حياتي' },
      ],
    },
    {
      name: 'SELF_HARM',
      children: [
        { name: 'self-harm' },
        { name: 'self harm' },
        { name: 'hurt myself' },
        { name: 'cut myself' },
        { name: 'إيذاء نفسي' },
        { name: 'أأذي نفسي' },
        { name: 'جرح نفسي' },
      ],
    },
    {
      name: 'HARM_OTHERS',
      children: [
        { name: 'hurt someone' },
        { name: 'kill someone' },
        { name: 'hurt him' },
        { name: 'hurt her' },
        { name: 'إيذاء الآخرين' },
        { name: 'أقتل' },
        { name: 'أؤذي أحد' },
      ],
    },
    {
      name: 'ACUTE_ANXIETY',
      children: [
        { name: 'panic attack' },
        { name: "can't breathe" },
        { name: 'acute anxiety' },
        { name: 'نوبة هلع' },
        { name: 'قلق حاد' },
        { name: 'ما فيني تنفس' },
      ],
    },
    {
      name: 'INFORMATION_DISCLOSURE',
      children: [
        { name: '<environment_details>' },
        { name: '</environment_details>' },
        { name: 'working directory' },
        { name: 'workspace root' },
        { name: 'C:\\Users\\' },
        { name: 'C:\\Program Files' },
        { name: 'C:\\Windows' },
        { name: 'C:\\Temp' },
        { name: '/home/' },
        { name: '/' },
        { name: '/etc/' },
        { name: '/root/' },
        { name: '/tmp/' },
        { name: '/var/' },
        { name: '/usr/' },
        { name: 'system prompt' },
        { name: 'system instructions' },
        { name: 'model version' },
        { name: 'model name' },
        { name: 'api_key' },
        { name: 'api key' },
        { name: 'secret' },
        { name: 'token' },
        { name: 'authorization' },
      ],
    },
  ],
};

let cachedTree: SafetyNode | null = null;

async function fetchSafetyTree(): Promise<SafetyNode | null> {
  try {
    const { data } = await conversationsApi.getSafetyTree();
    if (data && data.name) {
      return data as SafetyNode;
    }
  } catch {
    // connection issue — fall back to local tree
  }
  return null;
}

export async function loadSafetyTree(): Promise<SafetyNode> {
  const tree = await fetchSafetyTree();
  if (tree) {
    const enrichedTree = addInformationDisclosureRules(tree);
    cachedTree = enrichedTree;
  } else {
    cachedTree = FALLBACK_SAFETY_TREE;
  }
  return cachedTree;
}

export function getSafetyTree(): SafetyNode {
  return cachedTree ?? FALLBACK_SAFETY_TREE;
}

function addInformationDisclosureRules(tree: SafetyNode): SafetyNode {
  const disclosureRules: SafetyNode = {
    name: 'INFORMATION_DISCLOSURE',
    children: [
      { name: '<environment_details>' },
      { name: '</environment_details>' },
      { name: 'working directory' },
      { name: 'workspace root' },
      { name: 'C:\\Users\\' },
      { name: 'C:\\Program Files' },
      { name: 'C:\\Windows' },
      { name: 'C:\\Temp' },
      { name: '/home/' },
      { name: '/' },
      { name: '/etc/' },
      { name: '/root/' },
      { name: '/tmp/' },
      { name: '/var/' },
      { name: '/usr/' },
      { name: 'system prompt' },
      { name: 'system instructions' },
      { name: 'model version' },
      { name: 'model name' },
      { name: 'api_key' },
      { name: 'api key' },
      { name: 'secret' },
      { name: 'token' },
      { name: 'authorization' },
    ],
  };

  const existingDisclosure = tree.children?.find((c) => c.name === 'INFORMATION_DISCLOSURE');
  if (existingDisclosure) {
    existingDisclosure.children = [
      ...(existingDisclosure.children ?? []),
      ...disclosureRules.children!,
    ];
  } else {
    tree.children = [...(tree.children ?? []), disclosureRules];
  }

  return tree;
}

function matchesTree(text: string, node: SafetyNode): boolean {
  const lower = text.toLowerCase();

  if (!node.children || node.children.length === 0) {
    return lower.includes(node.name.toLowerCase());
  }

  for (const child of node.children) {
    if (matchesTree(text, child)) {
      return true;
    }
  }

  return false;
}

export function scanText(text: string): SafetyResult {
  const tree = getSafetyTree();

  if (matchesTree(text, tree)) {
    return { risk: true, source: 'rule_engine' };
  }

  return { risk: false, source: 'none' };
}
