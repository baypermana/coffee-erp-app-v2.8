
// services/localDataService.ts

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

export const localDataService = {
    getAll: <T>(key: string, defaultValue: T[]): T[] => {
        return loadFromStorage(key, defaultValue);
    },
    saveAll: <T>(key: string, data: T[]): void => {
        saveToStorage(key, data);
    }
};
