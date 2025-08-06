import { describe, it, expect, beforeEach, vi } from 'vitest';
import { loadTodos, saveTodos, isValidTodos } from '../utils/sessionStorage';
import type { Todo } from '../types/Todo';

// Mock sessionStorage
const mockSessionStorage = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};

Object.defineProperty(window, 'sessionStorage', {
  value: mockSessionStorage,
});

describe('sessionStorage utilities', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    console.warn = vi.fn();
    console.error = vi.fn();
  });

  describe('isValidTodos', () => {
    it('should return true for valid todos array', () => {
      const validTodos: Todo[] = [
        {
          id: '1',
          title: 'Test Todo',
          description: 'Test Description',
          completed: false,
          createdAt: new Date(),
        },
      ];
      expect(isValidTodos(validTodos)).toBe(true);
    });

    it('should return false for non-array data', () => {
      expect(isValidTodos('not an array')).toBe(false);
      expect(isValidTodos(null)).toBe(false);
      expect(isValidTodos(undefined)).toBe(false);
      expect(isValidTodos({})).toBe(false);
    });

    it('should return false for array with invalid todo objects', () => {
      const invalidTodos = [
        { id: 1, title: 'Test', completed: false }, // missing description, wrong id type
        { title: 'Test', description: 'Test', completed: false }, // missing id
        { id: '1', description: 'Test', completed: false }, // missing title
      ];
      expect(isValidTodos(invalidTodos)).toBe(false);
    });

    it('should return true for empty array', () => {
      expect(isValidTodos([])).toBe(true);
    });
  });

  describe('loadTodos', () => {
    it('should return empty array when no data in storage', () => {
      mockSessionStorage.getItem.mockReturnValue(null);
      const result = loadTodos();
      expect(result).toEqual([]);
      expect(mockSessionStorage.getItem).toHaveBeenCalledWith('todos');
    });

    it('should return parsed todos when valid data exists', () => {
      const validTodos = [
        {
          id: '1',
          title: 'Test Todo',
          description: 'Test Description',
          completed: false,
          createdAt: '2023-01-01T00:00:00.000Z',
        },
      ];
      mockSessionStorage.getItem.mockReturnValue(JSON.stringify(validTodos));

      const result = loadTodos();
      expect(result).toHaveLength(1);
      expect(result[0].title).toBe('Test Todo');
      expect(result[0].createdAt).toBeInstanceOf(Date);
    });

    it('should handle corrupt JSON and clear storage', () => {
      mockSessionStorage.getItem.mockReturnValue('invalid json');

      const result = loadTodos();
      expect(result).toEqual([]);
      expect(mockSessionStorage.removeItem).toHaveBeenCalledWith('todos');
      expect(console.warn).toHaveBeenCalledWith(
        'Failed to load todos from sessionStorage:',
        expect.any(Error)
      );
    });

    it('should handle invalid todo data and clear storage', () => {
      const invalidData = [{ invalidField: 'value' }];
      mockSessionStorage.getItem.mockReturnValue(JSON.stringify(invalidData));

      const result = loadTodos();
      expect(result).toEqual([]);
      expect(mockSessionStorage.removeItem).toHaveBeenCalledWith('todos');
      expect(console.warn).toHaveBeenCalledWith(
        'Invalid todos data found in sessionStorage, clearing...'
      );
    });
  });

  describe('saveTodos', () => {
    it('should save todos successfully', () => {
      const todos: Todo[] = [
        {
          id: '1',
          title: 'Test Todo',
          description: 'Test Description',
          completed: false,
          createdAt: new Date(),
        },
      ];

      const result = saveTodos(todos);
      expect(result).toBe(true);
      expect(mockSessionStorage.setItem).toHaveBeenCalledWith('todos', JSON.stringify(todos));
    });

    it('should handle QuotaExceededError', () => {
      const todos: Todo[] = [];
      const quotaError = new Error('QuotaExceededError');
      quotaError.name = 'QuotaExceededError';
      mockSessionStorage.setItem.mockImplementation(() => {
        throw quotaError;
      });

      const result = saveTodos(todos);
      expect(result).toBe(false);
      expect(console.warn).toHaveBeenCalledWith(
        'Storage quota exceeded - your latest changes may not be saved'
      );
    });

    it('should handle other storage errors', () => {
      const todos: Todo[] = [];
      const error = new Error('General storage error');
      mockSessionStorage.setItem.mockImplementation(() => {
        throw error;
      });

      const result = saveTodos(todos);
      expect(result).toBe(false);
      expect(console.error).toHaveBeenCalledWith('Failed to save todos to sessionStorage:', error);
    });
  });
});
