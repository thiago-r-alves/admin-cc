import type { IMaintenanceEvent, IMaintenanceInventory, MaintenanceEventType } from '../../models/MaintenanceInventory';
import { MaintenanceInventoryModel } from '../../models/MaintenanceInventory';

const INITIAL_COUNT = 29;
const INVENTORY_KEY = 'main';
const MAX_WRITE_ATTEMPTS = 5;

type MovementDirection = Exclude<MaintenanceEventType, 'initial'>;

const normalizeNumberKey = (number: string) => number.toLocaleLowerCase('pt-BR');

const compareNumbers = (a: string, b: string) =>
  a.localeCompare(b, 'pt-BR', { numeric: true, sensitivity: 'base' });

const serializeEvent = (event: IMaintenanceEvent) => ({
  _id: String(event._id || ''),
  type: event.type,
  quantity: event.quantity,
  numbers: event.numbers || [],
  createdAt: new Date(event.createdAt).toISOString(),
  createdBy: event.createdBy,
});

const serializeInventory = (inventory: Pick<IMaintenanceInventory, 'unidentifiedCount' | 'activeNumbers' | 'events'>) => ({
  total: inventory.unidentifiedCount + inventory.activeNumbers.length,
  unidentifiedCount: inventory.unidentifiedCount,
  activeNumbers: [...inventory.activeNumbers].sort(compareNumbers),
  events: inventory.events
    .map((event, index) => ({ event, index }))
    .sort((a, b) =>
      new Date(b.event.createdAt).getTime() - new Date(a.event.createdAt).getTime() || b.index - a.index,
    )
    .map(({ event }) => serializeEvent(event)),
});

const getOrCreateInventory = async () => {
  await MaintenanceInventoryModel.init();
  const createdAt = new Date();

  try {
    const inventory = await MaintenanceInventoryModel.findOneAndUpdate(
      { key: INVENTORY_KEY },
      {
        $setOnInsert: {
          key: INVENTORY_KEY,
          unidentifiedCount: INITIAL_COUNT,
          activeNumbers: [],
          revision: 0,
          events: [{
            type: 'initial',
            quantity: INITIAL_COUNT,
            numbers: [],
            createdAt,
          }],
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    if (!inventory) throw new Error('Não foi possível carregar o controle de manutenção.');
    return inventory;
  } catch (error: any) {
    if (error?.code !== 11000) throw error;
    const inventory = await MaintenanceInventoryModel.findOne({ key: INVENTORY_KEY });
    if (!inventory) throw error;
    return inventory;
  }
};

const normalizeNumbers = (input: unknown) => {
  if (!Array.isArray(input) || input.length === 0) {
    return { error: 'Informe pelo menos um número de caçamba.' };
  }

  const numbers: string[] = [];
  for (const value of input) {
    if (typeof value !== 'string' || !value.trim()) {
      return { error: 'Preencha o número de todas as caçambas.' };
    }
    numbers.push(value.trim());
  }

  const uniqueNumbers = new Set(numbers.map(normalizeNumberKey));
  if (uniqueNumbers.size !== numbers.length) {
    return { error: 'Informe números diferentes para cada caçamba.' };
  }

  return { numbers };
};

const getLatestKnownStateByNumber = (events: IMaintenanceEvent[], numbers: string[]) => {
  const wanted = new Set(numbers.map(normalizeNumberKey));
  const latest = new Map<string, MaintenanceEventType>();

  for (let index = events.length - 1; index >= 0 && latest.size < wanted.size; index -= 1) {
    const event = events[index];
    if (!event || event.type === 'initial') continue;
    for (const number of event.numbers || []) {
      const key = normalizeNumberKey(number);
      if (wanted.has(key) && !latest.has(key)) latest.set(key, event.type);
    }
  }

  return latest;
};

export const getMaintenanceInventory = async () => {
  const inventory = await getOrCreateInventory();
  return { status: 200, body: serializeInventory(inventory) };
};

export const recordMaintenanceMovement = async (
  direction: MovementDirection,
  inputNumbers: unknown,
  createdBy?: string,
) => {
  const normalized = normalizeNumbers(inputNumbers);
  if ('error' in normalized) return { status: 400, body: { message: normalized.error } };
  const numbers = normalized.numbers;
  const wantedKeys = numbers.map(normalizeNumberKey);

  for (let attempt = 0; attempt < MAX_WRITE_ATTEMPTS; attempt += 1) {
    const inventory = await getOrCreateInventory();
    const activeKeyToNumber = new Map(inventory.activeNumbers.map((number) => [normalizeNumberKey(number), number]));
    const latestKnownStates = getLatestKnownStateByNumber(inventory.events, numbers);

    let nextUnidentifiedCount = inventory.unidentifiedCount;
    let nextActiveNumbers = [...inventory.activeNumbers];

    if (direction === 'entrada') {
      const existingActive = numbers.find((number) => activeKeyToNumber.has(normalizeNumberKey(number)));
      if (existingActive) {
        return { status: 409, body: { message: `A caçamba ${existingActive} já está em manutenção.` } };
      }
      nextActiveNumbers = [...nextActiveNumbers, ...numbers];
    } else {
      let anonymousUnitsNeeded = 0;
      for (let index = 0; index < numbers.length; index += 1) {
        const number = numbers[index];
        const key = wantedKeys[index];
        if (activeKeyToNumber.has(key)) continue;

        const latestState = latestKnownStates.get(key);
        if (latestState === 'saida') {
          return { status: 409, body: { message: `A caçamba ${number} já foi retirada da manutenção.` } };
        }
        if (latestState === 'entrada') {
          return { status: 409, body: { message: `A caçamba ${number} não consta no saldo atual de manutenção.` } };
        }
        anonymousUnitsNeeded += 1;
      }

      if (anonymousUnitsNeeded > nextUnidentifiedCount) {
        return { status: 400, body: { message: 'A quantidade de caçambas informada excede o saldo em manutenção.' } };
      }

      nextUnidentifiedCount -= anonymousUnitsNeeded;
      const removedKeys = new Set(wantedKeys.filter((key) => activeKeyToNumber.has(key)));
      nextActiveNumbers = nextActiveNumbers.filter((number) => !removedKeys.has(normalizeNumberKey(number)));
    }

    const event: IMaintenanceEvent = {
      type: direction,
      quantity: numbers.length,
      numbers,
      createdAt: new Date(),
      ...(createdBy ? { createdBy } : {}),
    };

    const updated = await MaintenanceInventoryModel.findOneAndUpdate(
      { key: INVENTORY_KEY, revision: inventory.revision },
      {
        $set: {
          unidentifiedCount: nextUnidentifiedCount,
          activeNumbers: nextActiveNumbers,
        },
        $push: { events: event },
        $inc: { revision: 1 },
      },
      { new: true, runValidators: true },
    );

    if (updated) return { status: 200, body: serializeInventory(updated) };
  }

  return {
    status: 409,
    body: { message: 'O controle foi atualizado por outra operação. Atualize a tela e tente novamente.' },
  };
};
