import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { IMaintenanceInventory } from '../../../interfaces';
import { MaintenanceTab } from './MaintenanceTab';

vi.mock('../../../services/api', () => ({ apiUrl: 'http://api.test' }));

const makeResponse = (body: unknown, ok = true, status = ok ? 200 : 400) => ({
  ok,
  status,
  json: async () => body,
}) as Response;

const initialInventory: IMaintenanceInventory = {
  total: 29,
  unidentifiedCount: 29,
  activeNumbers: [],
  events: [
    {
      _id: 'initial-event',
      type: 'initial',
      quantity: 29,
      numbers: [],
      createdAt: '2026-12-13T12:00:00.000Z',
    },
  ],
};

describe('MaintenanceTab', () => {
  it('shows the opening balance and adjusts the number fields and total after an entry', async () => {
    const updatedInventory: IMaintenanceInventory = {
      total: 31,
      unidentifiedCount: 29,
      activeNumbers: ['A-1', 'A-2'],
      events: [
        {
          _id: 'entry-event',
          type: 'entrada',
          quantity: 2,
          numbers: ['A-1', 'A-2'],
          createdAt: '2026-12-13T13:00:00.000Z',
        },
        ...initialInventory.events,
      ],
    };
    const authenticatedFetch = vi.fn(async (url: string, options?: RequestInit) => {
      if (url.endsWith('/maintenance/movements') && options?.method === 'POST') return makeResponse(updatedInventory);
      return makeResponse(initialInventory);
    });

    render(<MaintenanceTab authenticatedFetch={authenticatedFetch} />);

    expect(await screen.findByTestId('maintenance-total')).toHaveTextContent('29');
    expect(screen.getByText('Saldo inicial')).toBeInTheDocument();
    expect(screen.getByTestId('maintenance-unidentified-count')).toHaveTextContent('29 sem número identificado');

    fireEvent.click(screen.getByTestId('maintenance-add'));
    const modal = screen.getByTestId('maintenance-movement-modal');
    const quantity = within(modal).getByTestId('maintenance-quantity');
    fireEvent.change(quantity, { target: { value: '2' } });
    expect(within(modal).getByTestId('maintenance-number-2')).toBeInTheDocument();

    fireEvent.change(within(modal).getByTestId('maintenance-number-1'), { target: { value: 'A-1' } });
    fireEvent.change(within(modal).getByTestId('maintenance-number-2'), { target: { value: 'a-1' } });
    expect(within(modal).getByTestId('maintenance-submit')).toBeDisabled();

    fireEvent.change(within(modal).getByTestId('maintenance-number-2'), { target: { value: 'A-2' } });
    fireEvent.click(within(modal).getByTestId('maintenance-submit'));

    await waitFor(() => expect(screen.getByTestId('maintenance-total')).toHaveTextContent('31'));
    expect(authenticatedFetch).toHaveBeenCalledWith('http://api.test/maintenance/movements', expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({ type: 'entrada', numbers: ['A-1', 'A-2'] }),
    }));
    expect(screen.getByText('Números: A-1, A-2')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('sends the selected number when removing a caçamba', async () => {
    const inventoryWithBucket: IMaintenanceInventory = {
      total: 30,
      unidentifiedCount: 29,
      activeNumbers: ['501'],
      events: [
        { _id: 'entry-event', type: 'entrada', quantity: 1, numbers: ['501'], createdAt: '2026-12-13T13:00:00.000Z' },
        ...initialInventory.events,
      ],
    };
    const removedInventory: IMaintenanceInventory = {
      total: 29,
      unidentifiedCount: 29,
      activeNumbers: [],
      events: [
        { _id: 'exit-event', type: 'saida', quantity: 1, numbers: ['501'], createdAt: '2026-12-13T14:00:00.000Z' },
        ...inventoryWithBucket.events,
      ],
    };
    const authenticatedFetch = vi.fn(async (url: string, options?: RequestInit) => {
      if (url.endsWith('/maintenance/movements') && options?.method === 'POST') return makeResponse(removedInventory);
      return makeResponse(inventoryWithBucket);
    });

    render(<MaintenanceTab authenticatedFetch={authenticatedFetch} />);
    await screen.findByTestId('maintenance-total');
    fireEvent.click(screen.getByTestId('maintenance-remove'));
    const modal = screen.getByTestId('maintenance-movement-modal');
    fireEvent.change(within(modal).getByTestId('maintenance-number-1'), { target: { value: '501' } });
    fireEvent.click(within(modal).getByTestId('maintenance-submit'));

    await waitFor(() => expect(screen.getByTestId('maintenance-total')).toHaveTextContent('29'));
    expect(authenticatedFetch).toHaveBeenCalledWith('http://api.test/maintenance/movements', expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({ type: 'saida', numbers: ['501'] }),
    }));
    expect(screen.getByText('Saída da manutenção')).toBeInTheDocument();
  });
});
