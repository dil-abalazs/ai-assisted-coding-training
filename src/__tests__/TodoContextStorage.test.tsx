import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { TodoProvider } from '../contexts/TodoContext';
import { ToastProvider } from '../components/Toast';
import { useTodo } from '../hooks/useTodo';
import * as sessionStorageUtils from '../utils/sessionStorage';

// Mock the sessionStorage utilities
vi.mock('../utils/sessionStorage', () => ({
  loadTodos: vi.fn(),
  saveTodos: vi.fn(),
  isValidTodos: vi.fn(),
}));

// Test component that uses the TodoContext
const TestComponent = () => {
  const { todos, addTodo } = useTodo();

  return (
    <div>
      <div data-testid="todo-count">{todos.length}</div>
      <button onClick={() => addTodo('Test Todo', 'Test Description')} data-testid="add-todo">
        Add Todo
      </button>
      {todos.map(todo => (
        <div key={todo.id} data-testid="todo-item">
          {todo.title}
        </div>
      ))}
    </div>
  );
};

const TestWrapper = ({ children }: { children: React.ReactNode }) => (
  <ToastProvider>
    <TodoProvider>{children}</TodoProvider>
  </ToastProvider>
);

describe('TodoContext with sessionStorage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    console.warn = vi.fn();
  });

  it('should hydrate todos from sessionStorage on mount', async () => {
    const mockTodos = [
      {
        id: '1',
        title: 'Stored Todo',
        description: 'From storage',
        completed: false,
        createdAt: new Date(),
      },
    ];

    vi.mocked(sessionStorageUtils.loadTodos).mockReturnValue(mockTodos);
    vi.mocked(sessionStorageUtils.saveTodos).mockReturnValue(true);

    render(
      <TestWrapper>
        <TestComponent />
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.getByTestId('todo-count')).toHaveTextContent('1');
      expect(screen.getByText('Stored Todo')).toBeInTheDocument();
    });

    expect(sessionStorageUtils.loadTodos).toHaveBeenCalledOnce();
  });

  it('should save todos to sessionStorage when state changes', async () => {
    vi.mocked(sessionStorageUtils.loadTodos).mockReturnValue([]);
    vi.mocked(sessionStorageUtils.saveTodos).mockReturnValue(true);

    render(
      <TestWrapper>
        <TestComponent />
      </TestWrapper>
    );

    fireEvent.click(screen.getByTestId('add-todo'));

    await waitFor(() => {
      expect(screen.getByTestId('todo-count')).toHaveTextContent('1');
    });

    // Should be called only once after adding todo (initial state loaded from storage, no save on mount)
    expect(sessionStorageUtils.saveTodos).toHaveBeenCalledTimes(1);
  });

  it('should show toast when storage quota is exceeded', async () => {
    vi.mocked(sessionStorageUtils.loadTodos).mockReturnValue([]);
    vi.mocked(sessionStorageUtils.saveTodos).mockReturnValue(false); // Simulate quota exceeded

    render(
      <TestWrapper>
        <TestComponent />
      </TestWrapper>
    );

    fireEvent.click(screen.getByTestId('add-todo'));

    await waitFor(() => {
      expect(screen.getByText(/Storage quota exceeded/)).toBeInTheDocument();
    });
  });

  it('should start with empty array when loadTodos returns empty', async () => {
    vi.mocked(sessionStorageUtils.loadTodos).mockReturnValue([]);
    vi.mocked(sessionStorageUtils.saveTodos).mockReturnValue(true);

    render(
      <TestWrapper>
        <TestComponent />
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.getByTestId('todo-count')).toHaveTextContent('0');
    });

    expect(sessionStorageUtils.loadTodos).toHaveBeenCalledOnce();
  });
});
