
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { Session } from '@supabase/supabase-js';
import { User, Supplier, PurchaseOrder, StockItem, SalesRecord, GreenBeanGrade, RoastProfile, ExternalRoastLog, CuppingSession, Blend, WarehouseLog, AlertSetting, Packaging, Expense } from '../types';

// =================================================================================
// IMPORTANT: CONFIGURATION REQUIRED
// =================================================================================
// Replace the placeholder values below with your actual Supabase credentials.
// You can find these in your Supabase project settings under "API".
const SUPABASE_URL: string = 'https://gbqtlqoijmsipkmzdhlr.supabase.co';
const SUPABASE_ANON_KEY: string = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdicXRscW9pam1zaXBrbXpkaGxyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjEzMjIzNzcsImV4cCI6MjA3Njg5ODM3N30.QiYpzz7fqV6htdkXsT6cTMTIf3yD1ns1uKYGpewACLs';
// =================================================================================

export const isSupabaseConfigured = SUPABASE_URL && SUPABASE_ANON_KEY && SUPABASE_URL !== 'YOUR_SUPABASE_URL';

let supabaseClient: SupabaseClient | null = null;

// Lazy initialization of the Supabase client.
// This function prevents the app from crashing on startup if credentials are not set.
const getSupabaseClient = (): SupabaseClient => {
    if (supabaseClient) {
        return supabaseClient;
    }
    if (isSupabaseConfigured) {
        supabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
        return supabaseClient;
    }
    throw new Error('Supabase is not configured. Please edit services/supabaseService.ts');
};


const createCrudFor = <T extends { id:string }>(tableName: string) => ({
    fetchAll: async (): Promise<T[]> => {
        const supabase = getSupabaseClient();
        const { data, error } = await supabase.from(tableName).select('*');
        if (error) {
            console.error(`Error fetching from ${tableName}:`, error);
            throw error;
        }
        return data as T[];
    },
    add: async (item: Omit<T, 'id'>): Promise<T> => {
        const supabase = getSupabaseClient();
        const { data, error } = await supabase
            .from(tableName)
            .insert([item as any]) 
            .select();
        if (error) {
            console.error(`Error adding to ${tableName}:`, error);
            throw error;
        }
        return data[0] as T;
    },
    update: async (id: string, updates: Partial<T>): Promise<void> => {
        const supabase = getSupabaseClient();
        const { error } = await supabase
            .from(tableName)
            .update(updates as any)
            .eq('id', id);
        if (error) {
            console.error(`Error updating in ${tableName}:`, error);
            throw error;
        }
    },
    remove: async (id: string): Promise<void> => {
        const supabase = getSupabaseClient();
        const { error } = await supabase
            .from(tableName)
            .delete()
            .eq('id', id);
        if (error) {
            console.error(`Error removing from ${tableName}:`, error);
            throw error;
        }
    },
});

const auth = {
    signIn: async (email: string, password: string) => {
        const supabase = getSupabaseClient();
        return supabase.auth.signInWithPassword({ email, password });
    },
    signOut: async () => {
        const supabase = getSupabaseClient();
        return supabase.auth.signOut();
    },
    getSession: async (): Promise<Session | null> => {
        if (!isSupabaseConfigured) return null;
        const supabase = getSupabaseClient();
        const { data } = await supabase.auth.getSession();
        return data.session;
    },
    onAuthStateChange: (callback: (session: Session | null) => void) => {
        if (!isSupabaseConfigured) return { unsubscribe: () => {} };
        const supabase = getSupabaseClient();
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            callback(session);
        });
        return subscription;
    },
    getUserProfile: async (userId: string): Promise<User | null> => {
        const supabase = getSupabaseClient();
        const { data, error } = await supabase
            .from('users')
            .select('id, username, role')
            .eq('id', userId)
            .single();

        if (error) {
            console.error('Error fetching user profile:', error);
            return null;
        }
        return data as User;
    }
};

export const api = {
    users: createCrudFor<User>('users'),
    suppliers: createCrudFor<Supplier>('suppliers'),
    purchaseOrders: createCrudFor<PurchaseOrder>('purchaseOrders'),
    stock: createCrudFor<StockItem>('stock'),
    sales: createCrudFor<SalesRecord>('sales'),
    grades: createCrudFor<GreenBeanGrade>('grades'),
    roasts: createCrudFor<RoastProfile>('roasts'),
    externalRoasts: createCrudFor<ExternalRoastLog>('externalRoasts'),
    cuppings: createCrudFor<CuppingSession>('cuppings'),
    blends: createCrudFor<Blend>('blends'),
    warehouseLogs: createCrudFor<WarehouseLog>('warehouseLogs'),
    alertSettings: createCrudFor<AlertSetting>('alertSettings'),
    packaging: createCrudFor<Packaging>('packaging'),
    expenses: createCrudFor<Expense>('expenses'),
    auth,
};
