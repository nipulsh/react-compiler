import { h } from '../core/h';
import { Component } from '../core/component';
import { useEffect } from '../hooks/useEffect';
import { useState } from '../hooks/useState';

/** Functional component with hooks */
export function CounterFC(props: { initial?: number }) {
  const [count, setCount] = useState(props.initial ?? 0);

  useEffect(() => {
    console.log('[CounterFC] mounted');
    return () => console.log('[CounterFC] cleanup');
  }, []);

  useEffect(() => {
    console.log('[CounterFC] count changed to', count);
  }, [count]);

  return h('div', { class: 'counter' }, [
    h('h2', {}, ['Functional Counter']),
    h('p', { class: 'count-display' }, [`Count: ${count}`]),
    h('button', {
      class: 'btn',
      onClick: () => setCount(count + 1),
    }, ['+ Increment']),
    h('button', {
      class: 'btn btn-secondary',
      onClick: () => setCount(count - 1),
    }, ['- Decrement']),
  ]);
}

/** Class-based counter component */
export class Counter extends Component {
  state = { count: 0 };

  onMount(): void {
    console.log('[Counter] mounted');
  }

  onUpdate(_prevProps: import('../shared/types').VNodeProps, prevState: Record<string, unknown>): void {
    console.log('[Counter] updated:', prevState.count, '→', this.state.count);
  }

  onDestroy(): void {
    console.log('[Counter] destroyed');
  }

  increment(): void {
    this.setState({ count: (this.state.count as number) + 1 });
  }

  decrement(): void {
    this.setState({ count: (this.state.count as number) - 1 });
  }

  render() {
    return h('div', { class: 'counter' }, [
      h('h2', {}, ['Class Counter']),
      h('p', { class: 'count-display' }, [`Count: ${this.state.count}`]),
      h('button', { class: 'btn', onClick: () => this.increment() }, ['+ Increment']),
      h('button', { class: 'btn btn-secondary', onClick: () => this.decrement() }, ['- Decrement']),
      h('button', {
        class: 'btn btn-danger',
        onClick: () => {
          // Multiple setState calls — batched into one rerender
          this.setState({ count: 0 });
          this.setState({ count: 0 });
          this.setState({ count: 0 });
        },
      }, ['Reset (batched)']),
    ]);
  }
}
