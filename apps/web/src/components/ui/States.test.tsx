import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { StatusBadge } from './Badge';
import { EmptyState, ErrorState, Spinner } from './States';

describe('StatusBadge', () => {
  it('renders the friendly label for a known status', () => {
    render(<StatusBadge status="en_route" />);
    expect(screen.getByText('Responder En Route')).toBeInTheDocument();
  });

  it('falls back to a readable label for unknown statuses', () => {
    render(<StatusBadge status="awaiting_review" />);
    expect(screen.getByText('awaiting review')).toBeInTheDocument();
  });
});

describe('EmptyState', () => {
  it('renders the title and description', () => {
    render(<EmptyState title="Nothing here" description="Try another filter." />);
    expect(screen.getByRole('heading', { name: 'Nothing here' })).toBeInTheDocument();
    expect(screen.getByText('Try another filter.')).toBeInTheDocument();
  });

  it('renders an optional action', () => {
    render(<EmptyState title="No items" action={<button type="button">Report an item</button>} />);
    expect(screen.getByRole('button', { name: 'Report an item' })).toBeInTheDocument();
  });
});

describe('ErrorState', () => {
  it('shows the message and retries', () => {
    const onRetry = vi.fn();
    render(<ErrorState message="Network down." onRetry={onRetry} />);

    expect(screen.getByText('Network down.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('uses the offline copy when offline', () => {
    render(<ErrorState message="No connection." offline />);
    expect(screen.getByRole('heading', { name: 'You are offline' })).toBeInTheDocument();
  });
});

describe('Spinner', () => {
  it('exposes an accessible status label', () => {
    render(<Spinner label="Loading alerts" />);
    expect(screen.getByRole('status', { name: 'Loading alerts' })).toBeInTheDocument();
  });
});
