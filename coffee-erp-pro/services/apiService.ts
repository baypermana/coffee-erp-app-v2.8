import { User, Supplier, PurchaseOrder, StockItem, SalesRecord, GreenBeanGrade, RoastProfile, ExternalRoastLog, CuppingSession, Blend, WarehouseLog, AlertSetting, Packaging, Expense } from '../types';

// This service simulates an API by using localStorage with an artificial delay.
// This prepares the application architecture for a real backend.

const SIMULATED_DELAY = 600; // ms

// --- Helper Functions ---
const simulateNetwork = <T>(callback: () => T): Promise<T> => {
    return new Promise(resolve => {
        setTimeout(() => {
            resolve(callback());
        }, SIMULATED_DELAY);
    });
};

const loadFromStorage = <T>(key: string, defaultValue: T): T => {
    try {
        const saved = localStorage.getItem(key);
        return saved ? JSON.parse(saved) : defaultValue;
    } catch (error) {
        console.error(`Failed to parse ${key} from localStorage`, error);
        return defaultValue;
    }
};

const saveToStorage = <T>(key: string, data: T): void => {
    try {
        localStorage.setItem(key, JSON.stringify(data));
    } catch (error) {
        console.error(`Failed to save ${key} to localStorage`, error);
    }
};

const createCrudFor = <T extends { id: string }>(storageKey: string, initialData: T[]) => {
    if (!localStorage.getItem(storageKey)) {
        saveToStorage(storageKey, initialData);
    }

    return {
        fetchAll: (): Promise<T[]> => simulateNetwork(() => loadFromStorage(storageKey, [])),
        add: (item: Omit<T, 'id'>): Promise<T> => simulateNetwork(() => {
            const all = loadFromStorage<T[]>(storageKey, []);
            const newItem = { ...item, id: `id_${Date.now()}_${Math.random()}` } as T;
            const updated = [...all, newItem];
            saveToStorage(storageKey, updated);
            return newItem;
        }),
        update: (id: string, updates: Partial<T>): Promise<T> => simulateNetwork(() => {
            const all = loadFromStorage<T[]>(storageKey, []);
            let updatedItem: T | null = null;
            const updated = all.map(i => {
                if (i.id === id) {
                    updatedItem = { ...i, ...updates };
                    return updatedItem;
                }
                return i;
            });
            if (!updatedItem) throw new Error(`Item not found: ${id}`);
            saveToStorage(storageKey, updated);
            return updatedItem;
        }),
        remove: (id: string): Promise<void> => simulateNetwork(() => {
            const all = loadFromStorage<T[]>(storageKey, []);
            const updated = all.filter(item => item.id !== id);
            saveToStorage(storageKey, updated);
        }),
    };
};

export const createApi = <T extends { id: string }>(storageKey: string, initialData: T[]) => createCrudFor<T>(storageKey, initialData);
