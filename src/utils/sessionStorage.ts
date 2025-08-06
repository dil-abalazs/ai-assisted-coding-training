import type { Todo } from '../types/Todo';

const STORAGE_KEY = 'todos';

/**
 * Validates if data is a valid array of Todo objects
 */
export function isValidTodos(data: unknown): data is Todo[] {
  if (!Array.isArray(data)) {
    return false;
  }

  return data.every(item => {
    return (
      typeof item === 'object' &&
      item !== null &&
      typeof item.id === 'string' &&
      typeof item.title === 'string' &&
      typeof item.completed === 'boolean' &&
      typeof item.description === 'string' &&
      (item.createdAt instanceof Date || typeof item.createdAt === 'string')
    );
  });
}

/**
 * Loads todos from sessionStorage
 * Returns empty array if no data, parse error, or validation failure
 */
export function loadTodos(): Todo[] {
  try {
    const storedData = window.sessionStorage.getItem(STORAGE_KEY);
    if (!storedData) {
      return [];
    }

    const parsed = JSON.parse(storedData);

    // Convert string dates back to Date objects
    if (Array.isArray(parsed)) {
      const todosWithDates = parsed.map(todo => ({
        ...todo,
        createdAt: new Date(todo.createdAt),
      }));

      if (isValidTodos(todosWithDates)) {
        return todosWithDates;
      }
    }

    // If validation fails, clear corrupt data and return empty array
    console.warn('Invalid todos data found in sessionStorage, clearing...');
    window.sessionStorage.removeItem(STORAGE_KEY);
    return [];
  } catch (error) {
    console.warn('Failed to load todos from sessionStorage:', error);
    // Clear corrupt data
    window.sessionStorage.removeItem(STORAGE_KEY);
    return [];
  }
}

/**
 * Saves todos to sessionStorage
 * Returns true if successful, false if quota exceeded or other error
 */
export function saveTodos(todos: Todo[]): boolean {
  try {
    const serialized = JSON.stringify(todos);
    window.sessionStorage.setItem(STORAGE_KEY, serialized);
    return true;
  } catch (error) {
    if (error instanceof Error && error.name === 'QuotaExceededError') {
      console.warn('Storage quota exceeded - your latest changes may not be saved');
      return false;
    }
    console.error('Failed to save todos to sessionStorage:', error);
    return false;
  }
}
