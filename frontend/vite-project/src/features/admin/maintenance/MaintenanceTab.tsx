import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import type { IMaintenanceEvent, IMaintenanceInventory } from '../../../interfaces';
import { apiUrl } from '../../../services/api';

type MovementDirection = 'entrada' | 'saida';

type MaintenanceTabProps = {
  authenticatedFetch: (url: string, options?: RequestInit) => Promise<Response>;
};

type MovementModalProps = {
  direction: MovementDirection;
  inventory: IMaintenanceInventory;
  onClose: () => void;
  onSubmit: (direction: MovementDirection, numbers: string[]) => Promise<void>;
};

const eventTypeLabels: Record<IMaintenanceEvent['type'], string> = {
  initial: 'Saldo inicial',
  entrada: 'Entrada em manutenção',
  saida: 'Saída da manutenção',
};

const formatDate = (value: string) =>
  new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(value));

const readResponseMessage = async (response: Response) => {
  try {
    const body = await response.json() as { message?: string };
    return body.message || 'Não foi possível concluir a operação.';
  } catch {
    return 'Não foi possível concluir a operação.';
  }
};

const MovementModal = ({ direction, inventory, onClose, onSubmit }: MovementModalProps) => {
  const [quantity, setQuantity] = useState('1');
  const [numbers, setNumbers] = useState(['']);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const quantityNumber = Number(quantity);
  const validQuantity = Number.isSafeInteger(quantityNumber) && quantityNumber > 0;
  const validExitQuantity = direction !== 'saida' || quantityNumber <= inventory.total;
  const hasAllNumbers = numbers.length === quantityNumber && numbers.every((number) => number.trim().length > 0);
  const hasUniqueNumbers = new Set(numbers.map((number) => number.trim().toLocaleLowerCase('pt-BR'))).size === numbers.length;
  const canSubmit = validQuantity && validExitQuantity && hasAllNumbers && hasUniqueNumbers && !saving;
  const title = direction === 'entrada' ? 'Adicionar caçamba' : 'Remover caçamba';

  const handleQuantityChange = (value: string) => {
    setQuantity(value);
    const nextQuantity = Number(value);
    if (!Number.isSafeInteger(nextQuantity) || nextQuantity < 1) return;
    setNumbers((current) => {
      if (nextQuantity === current.length) return current;
      if (nextQuantity < current.length) return current.slice(0, nextQuantity);
      return [...current, ...Array.from({ length: nextQuantity - current.length }, () => '')];
    });
  };

  const handleNumberChange = (index: number, value: string) => {
    setNumbers((current) => current.map((number, numberIndex) => numberIndex === index ? value : number));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;

    setSaving(true);
    setError(null);
    try {
      await onSubmit(direction, numbers.map((number) => number.trim()));
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Não foi possível concluir a operação.');
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1100] flex items-center justify-center overflow-y-auto bg-black/50 p-4"
      onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) onClose(); }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="maintenance-modal-title"
        className="my-auto box-border w-[min(28rem,calc(100vw-2rem))] rounded-ui-lg border border-gray-200 bg-white shadow-2xl"
        data-testid="maintenance-movement-modal"
      >
        <header className="flex items-start justify-between gap-4 border-b border-gray-200 px-5 py-4">
          <div>
            <h2 id="maintenance-modal-title" className="m-0 text-xl font-black text-gray-950">{title}</h2>
            <p className="mb-0 mt-1 text-sm text-gray-600">
              Informe a quantidade e o número de cada caçamba.
            </p>
          </div>
          <button
            type="button"
            aria-label="Fechar"
            disabled={saving}
            onClick={onClose}
            className="cursor-pointer rounded-ui-sm border-0 bg-transparent px-2 py-1 text-2xl leading-none text-gray-500 hover:bg-gray-100 disabled:cursor-not-allowed"
          >
            ×
          </button>
        </header>

        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 px-5 py-5">
            <label className="grid gap-2 text-sm font-bold text-gray-700" htmlFor="maintenance-quantity">
              Quantas caçambas?
              <input
                id="maintenance-quantity"
                type="number"
                min="1"
                step="1"
                max={direction === 'saida' ? inventory.total : undefined}
                value={quantity}
                onChange={(event) => handleQuantityChange(event.target.value)}
                className="min-h-11 rounded-ui-md border border-gray-300 px-3 text-base font-medium text-gray-950 outline-none focus:border-brand focus:ring-2 focus:ring-brand-focus"
                data-testid="maintenance-quantity"
              />
            </label>

            {numbers.length > 0 && (
              <div className="grid max-h-[45vh] gap-3 overflow-y-auto pr-1">
                {numbers.map((number, index) => (
                  <label key={index} className="grid gap-2 text-sm font-bold text-gray-700">
                    Número da caçamba {index + 1}
                    <input
                      type="text"
                      value={number}
                      onChange={(event) => handleNumberChange(index, event.target.value)}
                      placeholder="Ex.: 123"
                      autoFocus={index === 0}
                      className="min-h-11 rounded-ui-md border border-gray-300 px-3 text-base font-medium text-gray-950 outline-none focus:border-brand focus:ring-2 focus:ring-brand-focus"
                      data-testid={`maintenance-number-${index + 1}`}
                    />
                  </label>
                ))}
              </div>
            )}

            {!validQuantity && <p className="m-0 text-sm text-red-700">Informe uma quantidade inteira maior que zero.</p>}
            {validQuantity && !validExitQuantity && (
              <p className="m-0 text-sm text-red-700">A quantidade não pode ser maior que o saldo de {inventory.total} caçambas.</p>
            )}
            {hasAllNumbers && !hasUniqueNumbers && (
              <p className="m-0 text-sm text-red-700">Informe números diferentes para cada caçamba.</p>
            )}
            {error && <p role="alert" className="m-0 rounded-ui-md bg-red-50 px-3 py-2 text-sm font-semibold text-red-800">{error}</p>}
          </div>

          <footer className="flex flex-col-reverse justify-end gap-2 border-t border-gray-200 px-5 py-4 sm:flex-row">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="min-h-11 cursor-pointer rounded-ui-md border border-gray-300 bg-white px-4 font-bold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!canSubmit}
              className="min-h-11 cursor-pointer rounded-ui-md border-0 bg-brand px-4 font-bold text-white hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
              data-testid="maintenance-submit"
            >
              {saving ? 'Salvando...' : title}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
};

export const MaintenanceTab = ({ authenticatedFetch }: MaintenanceTabProps) => {
  const [inventory, setInventory] = useState<IMaintenanceInventory | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [modalDirection, setModalDirection] = useState<MovementDirection | null>(null);

  const loadInventory = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const response = await authenticatedFetch(`${apiUrl}/maintenance`);
      if (!response.ok) throw new Error(await readResponseMessage(response));
      setInventory(await response.json() as IMaintenanceInventory);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Não foi possível carregar a manutenção.');
    } finally {
      setLoading(false);
    }
  }, [authenticatedFetch]);

  useEffect(() => {
    void loadInventory();
  }, [loadInventory]);

  const handleMovement = useCallback(async (direction: MovementDirection, numbers: string[]) => {
    const response = await authenticatedFetch(`${apiUrl}/maintenance/movements`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: direction, numbers }),
    });
    if (!response.ok) throw new Error(await readResponseMessage(response));
    setInventory(await response.json() as IMaintenanceInventory);
    setModalDirection(null);
    setNotice(direction === 'entrada' ? 'Entrada em manutenção registrada.' : 'Saída da manutenção registrada.');
  }, [authenticatedFetch]);

  const events = useMemo(() => inventory?.events || [], [inventory]);

  return (
    <section className="grid gap-5" data-testid="maintenance-tab">
      <header className="flex flex-col gap-4 rounded-ui-lg border border-gray-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="m-0 text-2xl font-black text-gray-950">Manutenção de caçambas</h1>
          <p className="mb-0 mt-1 text-sm text-gray-600">Controle as entradas e saídas de caçambas em manutenção.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => { setNotice(null); setModalDirection('entrada'); }}
            disabled={loading || Boolean(loadError)}
            className="min-h-11 cursor-pointer rounded-ui-md border-0 bg-brand px-4 font-bold text-white hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
            data-testid="maintenance-add"
          >
            + Adicionar caçamba
          </button>
          <button
            type="button"
            onClick={() => { setNotice(null); setModalDirection('saida'); }}
            disabled={loading || Boolean(loadError) || !inventory?.total}
            className="min-h-11 cursor-pointer rounded-ui-md border border-gray-300 bg-white px-4 font-bold text-gray-800 hover:border-brand hover:bg-brand-soft disabled:cursor-not-allowed disabled:opacity-50"
            data-testid="maintenance-remove"
          >
            Remover caçamba
          </button>
        </div>
      </header>

      {notice && (
        <p role="status" className="m-0 rounded-ui-md border border-green-200 bg-green-50 px-4 py-3 text-sm font-bold text-green-800">
          {notice}
        </p>
      )}

      {loading && <p role="status" className="m-0 rounded-ui-md border border-gray-200 bg-white p-5 text-gray-600">Carregando manutenção...</p>}

      {loadError && (
        <div className="grid gap-3 rounded-ui-md border border-red-200 bg-red-50 p-4 text-red-800">
          <p role="alert" className="m-0 font-semibold">{loadError}</p>
          <button type="button" onClick={() => void loadInventory()} className="w-fit cursor-pointer rounded-ui-md border border-red-300 bg-white px-4 py-2 font-bold text-red-800 hover:bg-red-100">
            Tentar novamente
          </button>
        </div>
      )}

      {!loading && !loadError && inventory && (
        <>
          <section className="grid gap-4 rounded-ui-lg border border-brand-border bg-white p-5 shadow-sm sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center" aria-label="Saldo de caçambas em manutenção">
            <div>
              <p className="m-0 text-sm font-bold uppercase tracking-wide text-gray-500">Em manutenção</p>
              <p className="mb-0 mt-1 text-4xl font-black leading-none text-brand" data-testid="maintenance-total">{inventory.total}</p>
              <p className="mb-0 mt-2 text-sm text-gray-600">{inventory.total === 1 ? 'caçamba em manutenção' : 'caçambas em manutenção'}</p>
            </div>
            <p className="m-0 rounded-ui-md bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900" data-testid="maintenance-unidentified-count">
              {inventory.unidentifiedCount} sem número identificado no saldo inicial
            </p>
          </section>

          <section className="overflow-hidden rounded-ui-lg border border-gray-200 bg-white shadow-sm" aria-labelledby="maintenance-history-heading">
            <div className="border-b border-gray-200 px-5 py-4">
              <h2 id="maintenance-history-heading" className="m-0 text-lg font-black text-gray-950">Histórico de manutenção</h2>
            </div>
            {events.length ? (
              <ol className="m-0 grid list-none divide-y divide-gray-100 p-0" data-testid="maintenance-history">
                {events.map((event) => (
                  <li key={event._id} className="grid gap-2 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
                    <div className="grid gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-black ${event.type === 'entrada' ? 'bg-green-100 text-green-800' : event.type === 'saida' ? 'bg-red-100 text-red-800' : 'bg-gray-100 text-gray-700'}`}>
                          {eventTypeLabels[event.type]}
                        </span>
                        <span className="text-sm font-bold text-gray-800">
                          {event.quantity} {event.quantity === 1 ? 'caçamba' : 'caçambas'}
                        </span>
                      </div>
                      <p className="m-0 break-words text-sm text-gray-600">
                        {event.numbers.length ? `Números: ${event.numbers.join(', ')}` : 'Números não informados'}
                      </p>
                    </div>
                    <time dateTime={event.createdAt} className="text-sm text-gray-500">{formatDate(event.createdAt)}</time>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="m-0 px-5 py-6 text-sm text-gray-500">Nenhuma movimentação registrada.</p>
            )}
          </section>
        </>
      )}

      {modalDirection && inventory && (
        <MovementModal
          direction={modalDirection}
          inventory={inventory}
          onClose={() => setModalDirection(null)}
          onSubmit={handleMovement}
        />
      )}
    </section>
  );
};
