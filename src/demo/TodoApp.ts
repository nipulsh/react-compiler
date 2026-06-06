import { h } from '../core/h';
import { Component } from '../core/component';
import { useEffect } from '../hooks/useEffect';

interface Todo {
  id: number;
  text: string;
  done: boolean;
}

let nextId = 1;

/** Todo app — demonstrates lists, keys, events, lifecycle, and effects */
export class TodoApp extends Component {
  state = {
    todos: [] as Todo[],
    input: '',
    filter: 'all' as 'all' | 'active' | 'done',
  };

  onMount(): void {
    console.log('[TodoApp] mounted');
  }

  onDestroy(): void {
    console.log('[TodoApp] destroyed');
  }

  addTodo(): void {
    const text = (this.state.input as string).trim();
    if (!text) return;

    const newTodo: Todo = { id: nextId++, text, done: false };
    this.setState({
      todos: [...(this.state.todos as Todo[]), newTodo],
      input: '',
    });
  }

  toggleTodo(id: number): void {
    this.setState({
      todos: (this.state.todos as Todo[]).map(t =>
        t.id === id ? { ...t, done: !t.done } : t,
      ),
    });
  }

  removeTodo(id: number): void {
    this.setState({
      todos: (this.state.todos as Todo[]).filter(t => t.id !== id),
    });
  }

  setFilter(filter: 'all' | 'active' | 'done'): void {
    this.setState({ filter });
  }

  render() {
    const todos = this.state.todos as Todo[];
    const filter = this.state.filter as string;
    const input = this.state.input as string;

    const filtered = todos.filter(t => {
      if (filter === 'active') return !t.done;
      if (filter === 'done') return t.done;
      return true;
    });

    const activeCount = todos.filter(t => !t.done).length;

    return h('div', { class: 'todo-app' }, [
      h('h2', {}, ['Todo App']),
      h('div', { class: 'todo-input-row' }, [
        h('input', {
          class: 'todo-input',
          type: 'text',
          placeholder: 'What needs to be done?',
          value: input,
          onInput: (e: Event) => {
            this.setState({ input: (e.target as HTMLInputElement).value });
          },
          onKeydown: (e: Event) => {
            if ((e as KeyboardEvent).key === 'Enter') this.addTodo();
          },
        }),
        h('button', { class: 'btn', onClick: () => this.addTodo() }, ['Add']),
      ]),
      h('div', { class: 'todo-filters' }, [
        h('button', {
          class: filter === 'all' ? 'filter-btn active' : 'filter-btn',
          onClick: () => this.setFilter('all'),
        }, ['All']),
        h('button', {
          class: filter === 'active' ? 'filter-btn active' : 'filter-btn',
          onClick: () => this.setFilter('active'),
        }, ['Active']),
        h('button', {
          class: filter === 'done' ? 'filter-btn active' : 'filter-btn',
          onClick: () => this.setFilter('done'),
        }, ['Done']),
      ]),
      h('p', { class: 'todo-count' }, [`${activeCount} item${activeCount !== 1 ? 's' : ''} left`]),
      h('ul', { class: 'todo-list' },
        filtered.map(todo =>
          h('li', {
            key: todo.id,
            class: todo.done ? 'todo-item done' : 'todo-item',
          }, [
            h('input', {
              type: 'checkbox',
              checked: todo.done,
              onChange: () => this.toggleTodo(todo.id),
            }),
            h('span', { class: 'todo-text' }, [todo.text]),
            h('button', {
              class: 'btn btn-danger btn-sm',
              onClick: () => this.removeTodo(todo.id),
            }, ['×']),
          ]),
        ),
      ),
      filtered.length === 0
        ? h('p', { class: 'empty-state' }, ['No todos here — add one above!'])
        : null,
    ]);
  }
}

/** Functional todo with useEffect */
export function TodoStats(props: { count: number }) {
  useEffect(() => {
    document.title = `${props.count} todos — My Own React`;
    return () => { document.title = 'My Own React'; };
  }, [props.count]);

  return h('p', { class: 'todo-stats' }, [`Tracking ${props.count} todos`]);
}
