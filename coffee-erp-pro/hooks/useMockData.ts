
import React, { useState, useEffect } from 'react';
import { User, Supplier, PurchaseOrder, StockItem, SalesRecord, GreenBeanGrade, RoastProfile, ExternalRoastLog, CuppingSession, Blend, WarehouseLog, AlertSetting, Packaging, Expense } from '../types';
import { api } from '../services/supabaseService';

interface CrudOperations<T extends { id: string }> {
    getAll: () => T[];
    getById: (id: string) => T | undefined;
    add: (item: Omit<T, 'id'>) => Promise<T>;
    update: (id: string, updatedItem: Partial<T>) => Promise<void>;
    remove: (id: string) => Promise<void>;
}

export const useMockData = () => {
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [users, setUsers] = useState<User[]>([]);
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
    const [stock, setStock] = useState<StockItem[]>([]);
    const [sales, setSales] = useState<SalesRecord[]>([]);
    const [grades, setGrades] = useState<GreenBeanGrade[]>([]);
    const [roasts, setRoasts] = useState<RoastProfile[]>([]);
    const [externalRoasts, setExternalRoasts] = useState<ExternalRoastLog[]>([]);
    const [cuppings, setCuppings] = useState<CuppingSession[]>([]);
    const [blends, setBlends] = useState<Blend[]>([]);
    const [warehouseLogs, setWarehouseLogs] = useState<WarehouseLog[]>([]);
    const [alertSettings, setAlertSettings] = useState<AlertSetting[]>([]);
    const [packaging, setPackaging] = useState<Packaging[]>([]);
    const [expenses, setExpenses] = useState<Expense[]>([]);

    useEffect(() => {
        const fetchAllData = async () => {
            setError(null);
            try {
                const results = await Promise.allSettled([
                    api.users.fetchAll(), api.suppliers.fetchAll(), api.purchaseOrders.fetchAll(),
                    api.stock.fetchAll(), api.sales.fetchAll(), api.grades.fetchAll(),
                    api.roasts.fetchAll(), api.externalRoasts.fetchAll(), api.cuppings.fetchAll(),
                    api.blends.fetchAll(), api.warehouseLogs.fetchAll(), api.alertSettings.fetchAll(),
                    api.packaging.fetchAll(), api.expenses.fetchAll()
                ]);

                const tableNames = [
                    'users', 'suppliers', 'purchaseOrders', 'stock', 'sales', 'grades', 
                    'roasts', 'externalRoasts', 'cuppings', 'blends', 'warehouseLogs', 
                    'alertSettings', 'packaging', 'expenses'
                ];

                const errors: string[] = [];
                results.forEach((result, index) => {
                    if (result.status === 'rejected') {
                        const reason = result.reason as any;
                        console.error(`Failed to load data for ${tableNames[index]}:`, reason);
                        errors.push(`- Could not load data for table: **${tableNames[index]}**. Reason: ${reason.message || 'Not Found'}`);
                    }
                });

                if (errors.length > 0) {
                     setError(`There was a problem connecting to your database. Please check the following:\n\n${errors.join('\n')}\n\n**Common Fix:** Double-check that all table names in your Supabase project exactly match the required names and that Row Level Security (RLS) is disabled for now.`);
                } else {
                     setUsers((results[0] as PromiseFulfillment<User[]>).value);
                     setSuppliers((results[1] as PromiseFulfillment<Supplier[]>).value);
                     setPurchaseOrders((results[2] as PromiseFulfillment<PurchaseOrder[]>).value);
                     setStock((results[3] as PromiseFulfillment<StockItem[]>).value);
                     setSales((results[4] as PromiseFulfillment<SalesRecord[]>).value);
                     setGrades((results[5] as PromiseFulfillment<GreenBeanGrade[]>).value);
                     setRoasts((results[6] as PromiseFulfillment<RoastProfile[]>).value);
                     setExternalRoasts((results[7] as PromiseFulfillment<ExternalRoastLog[]>).value);
                     setCuppings((results[8] as PromiseFulfillment<CuppingSession[]>).value);
                     setBlends((results[9] as PromiseFulfillment<Blend[]>).value);
                     setWarehouseLogs((results[10] as PromiseFulfillment<WarehouseLog[]>).value);
                     setAlertSettings((results[11] as PromiseFulfillment<AlertSetting[]>).value);
                     setPackaging((results[12] as PromiseFulfillment<Packaging[]>).value);
                     setExpenses((results[13] as PromiseFulfillment<Expense[]>).value);
                }
            } catch (error) {
                console.error("A critical error occurred during data fetching:", error);
                setError("A critical network error occurred. Please check your internet connection and Supabase credentials.");
            } finally {
                setIsLoading(false);
            }
        };
        
        // Helper type to satisfy TypeScript
        type PromiseFulfillment<T> = { status: 'fulfilled'; value: T; };

        fetchAllData();
    }, []);

    const createCrudOperations = <T extends { id: string }>(
        state: T[],
        setState: React.Dispatch<React.SetStateAction<T[]>>,
        apiCrud: {
            add: (item: Omit<T, 'id'>) => Promise<T>;
            update: (id: string, updatedItem: Partial<T>) => Promise<void>;
            remove: (id: string) => Promise<void>;
        }
    ): CrudOperations<T> => ({
        getAll: () => state,
        getById: (id: string) => state.find(item => item.id === id),
        add: async (item: Omit<T, 'id'>) => {
            const newItem = await apiCrud.add(item);
            setState(prev => [...prev, newItem]);
            return newItem;
        },
        update: async (id: string, updatedItem: Partial<T>) => {
            await apiCrud.update(id, updatedItem);
            setState(prev => prev.map(item => item.id === id ? { ...item, ...updatedItem } : item));
        },
        remove: async (id: string) => {
            await apiCrud.remove(id);
            setState(prev => prev.filter(item => item.id !== id));
        }
    });

    return {
        isLoading,
        error,
        users: createCrudOperations(users, setUsers, api.users),
        suppliers: createCrudOperations(suppliers, setSuppliers, api.suppliers),
        purchaseOrders: createCrudOperations(purchaseOrders, setPurchaseOrders, api.purchaseOrders),
        stock: createCrudOperations(stock, setStock, api.stock),
        sales: createCrudOperations(sales, setSales, api.sales),
        grades: createCrudOperations(grades, setGrades, api.grades),
        roasts: createCrudOperations(roasts, setRoasts, api.roasts),
        externalRoasts: createCrudOperations(externalRoasts, setExternalRoasts, api.externalRoasts),
        cuppings: createCrudOperations(cuppings, setCuppings, api.cuppings),
        blends: createCrudOperations(blends, setBlends, api.blends),
        warehouseLogs: createCrudOperations(warehouseLogs, setWarehouseLogs, api.warehouseLogs),
        alertSettings: createCrudOperations(alertSettings, setAlertSettings, api.alertSettings),
        packaging: createCrudOperations(packaging, setPackaging, api.packaging),
        expenses: createCrudOperations(expenses, setExpenses, api.expenses),
    };
};
