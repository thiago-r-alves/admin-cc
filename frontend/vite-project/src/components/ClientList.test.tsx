import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import ClientList from './ClientList';

describe('ClientList', () => {
  const client = {
    _id: 'client-1',
    clientName: 'Cliente Teste',
    cnpjCpf: '11.222.333/0001-44',
    email: 'cliente@example.com',
    email2: 'financeiro@example.com',
    rgInscricaoEstadual: 'IE-123',
    contactName: 'Contato',
    contactNumber: '99999-0000',
    contactName2: 'Contato Financeiro',
    contactNumber2: '98888-0000',
    address: 'Rua Teste',
    addressNumber: '10',
    neighborhood: 'Centro',
    city: 'Jacarei',
    cep: '12345-000',
  };

  it('exibe os dados adicionais de contato e RG/IE do cliente', () => {
    render(
      <ClientList
        clients={[client]}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.getByText('cliente@example.com')).toBeInTheDocument();
    expect(screen.getByText('financeiro@example.com')).toBeInTheDocument();
    expect(screen.getByText('Contato Financeiro · 98888-0000')).toBeInTheDocument();
    expect(screen.getByText('IE-123')).toBeInTheDocument();
  });

  it('não exibe botão de pedidos na lista de clientes', () => {
    render(
      <ClientList
        clients={[client]}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.queryByRole('button', { name: /pedidos/i })).not.toBeInTheDocument();
  });
});
