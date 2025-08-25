import { NodeService } from '../nodeService';
import { NodeCard } from '../../types/questn';

jest.mock('../../db/sqlite', () => ({
  getDb: jest.fn().mockResolvedValue({
    run: jest.fn().mockResolvedValue(undefined),
    get: jest.fn().mockResolvedValue(undefined),
    all: jest.fn().mockResolvedValue([]),
  }),
}));

describe('NodeService', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should create a new node and return it', async () => {
    const nodeData: Partial<NodeCard> = {
      kinds: ['text'],
      content: 'Test node',
      meta: {
        title: 'Test',
        owner: 'user1',
        tags: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    };
    const node = await NodeService.createNode(nodeData);
    expect(node).toHaveProperty('id');
    expect(node.content).toBe('Test node');
    expect(node.kinds).toContain('text');
  });

  it('should throw ValidationError if kinds is missing', async () => {
    await expect(NodeService.createNode({ content: 'No kinds' })).rejects.toThrow();
  });

  it('should use cache for getNodeById if available', async () => {
    const nodeData: Partial<NodeCard> = {
      kinds: ['text'],
      content: 'Cached node',
      meta: {
        title: 'Cached',
        owner: 'user1',
        tags: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    };
    const node = await NodeService.createNode(nodeData);
    // Should be cached now
    const cached = await NodeService.getNodeById(node.id);
    expect(cached).toEqual(node);
  });
});