import React, { useState, useMemo } from 'react';
import { useMockData } from '../hooks/useMockData';
import { View, Expense, ExpenseCategory, POStatus, PaymentStatus, StockItem, BeanVariety, User } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts';

interface FinancialManagementProps {
    data: ReturnType<typeof useMockData>;
    currentUser: User;
}

const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
    }).format(value);
};

const FinancialManagement: React.FC<FinancialManagementProps> = ({ data, currentUser }) => {
    const { sales, purchaseOrders, expenses, stock, blends, roasts, externalRoasts, warehouseLogs } = data;
    const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);

    const financialData = useMemo(() => {
        const allSales = sales.getAll();
        const allPOs = purchaseOrders.getAll();
        const allExpenses = expenses.getAll();
        const allStock = stock.getAll();
        const allBlends = blends.getAll();
        const allRoasts = roasts.getAll();
        const allExternalRoasts = externalRoasts.getAll();
        const allLogs = warehouseLogs.getAll();

        // Revenue
        const totalRevenue = allSales.reduce((sum, sale) => sum + sale.totalAmount, 0);

        // COGS Calculation Logic (similar to HPPCalculator)
        const getRoastedBeanCost = (roastedStock: StockItem): number => {
            if (roastedStock.variety === BeanVariety.BLEND) {
                 const blendLog = allLogs.find(l => l.itemId === roastedStock.id && l.notes.startsWith('Created blend:'));
                 if (!blendLog) return 0;
                 const blendNameMatch = blendLog.notes.match(/Created blend: (.*?) /);
                 if (!blendNameMatch) return 0;
                 const blendName = blendNameMatch[1];
                 const blend = allBlends.find(b => b.name === blendName);
                 return blend?.totalCostPerKg || 0;
            }
            const creationLog = allLogs.find(l => l.itemId === roastedStock.id && l.change > 0 && (l.notes.includes('From roast batch') || l.notes.includes('Received from external roastery')));
            if (!creationLog) return 0;
            const getCostFromPO = (greenBeanStockId: string, greenBeanVariety: BeanVariety): number => {
                const purchaseLog = allLogs.find(log => log.itemId === greenBeanStockId && log.change > 0 && log.notes.includes('Stock from PO'));
                if (!purchaseLog) return 0;
                const poIdMatch = purchaseLog.notes.match(/Stock from PO #(\w+)/);
                if (!poIdMatch) return 0;
                const po = allPOs.find(p => p.id === poIdMatch[1]);
                const poItem = po?.items.find(item => item.variety === greenBeanVariety);
                return poItem?.pricePerKg || 0;
            };
            const internalRoastMatch = creationLog.notes.match(/From roast batch (RB-[\w-]+)/);
            if (internalRoastMatch) {
                const batchId = internalRoastMatch[1];
                const roast = allRoasts.find(r => r.batchId === batchId);
                if (!roast) return 0;
                const greenBeanCostPerKg = getCostFromPO(roast.greenBeanStockId, roast.greenBeanVariety);
                const totalGreenBeanCost = greenBeanCostPerKg * roast.greenBeanWeightKg;
                const totalRoastingCost = roast.internalRoastingCostPerKg * roast.greenBeanWeightKg;
                if (roast.roastedWeightKg === 0) return 0;
                return (totalGreenBeanCost + totalRoastingCost) / roast.roastedWeightKg;
            }
            const externalRoastMatch = creationLog.notes.match(/Received from external roastery: (.*)/);
            if(externalRoastMatch) {
                const roasteryName = externalRoastMatch[1];
                const externalRoast = allExternalRoasts.find(er => er.roasteryName === roasteryName && er.dateReceived === creationLog.date);
                if(!externalRoast) return 0;
                const greenBeanCostPerKg = getCostFromPO(externalRoast.greenBeanStockId, externalRoast.greenBeanVariety);
                const totalGreenBeanCost = greenBeanCostPerKg * externalRoast.greenBeanWeightSentKg;
                const totalRoastingCost = externalRoast.roastingCostPerKg * externalRoast.greenBeanWeightSentKg;
                if(externalRoast.roastedBeanWeightReceivedKg === 0) return 0;
                return (totalGreenBeanCost + totalRoastingCost) / externalRoast.roastedBeanWeightReceivedKg;
            }
            return 0;
        };

        const totalCOGS = allSales.reduce((sum, sale) => {
            const saleCOGS = sale.items.reduce((itemSum, item) => {
                const stockItem = allStock.find(s => s.id === item.stockId);
                if (!stockItem) return itemSum;
                const costPerKg = getRoastedBeanCost(stockItem);
                return itemSum + (costPerKg * item.quantityKg);
            }, 0);
            return sum + saleCOGS;
        }, 0);

        // Expenses
        const totalExpenses = allExpenses.reduce((sum, exp) => sum + exp.amount, 0);
        
        // Profits
        const grossProfit = totalRevenue - totalCOGS;
        const netProfit = grossProfit - totalExpenses;
        
        // Debt & Receivables
        const accountsReceivable = allSales.filter(s => s.paymentStatus === PaymentStatus.UNPAID).reduce((sum, s) => sum + s.totalAmount, 0);
        const accountsPayable = allPOs.filter(p => p.status === POStatus.PENDING || p.status === POStatus.APPROVED).reduce((sum, p) => sum + p.items.reduce((itemSum, i) => itemSum + i.pricePerKg * i.quantityKg, 0), 0);

        // Chart Data
        const monthlyData = allSales.reduce((acc, sale) => {
            const month = new Date(sale.saleDate).toLocaleString('default', { month: 'short', year: 'numeric' });
            if (!acc[month]) {
                acc[month] = { name: month, Pemasukan: 0, Pengeluaran: 0 };
            }
            acc[month].Pemasukan += sale.totalAmount;
            return acc;
        }, {} as Record<string, {name: string, Pemasukan: number, Pengeluaran: number}>);

        allExpenses.forEach(exp => {
             const month = new Date(exp.date).toLocaleString('default', { month: 'short', year: 'numeric' });
             if (!monthlyData[month]) {
                monthlyData[month] = { name: month, Pemasukan: 0, Pengeluaran: 0 };
            }
            monthlyData[month].Pengeluaran += exp.amount;
        });

        const chartData = Object.values(monthlyData).sort((a: {name: string}, b: {name: string}) => new Date(a.name).getTime() - new Date(b.name).getTime());

        return { totalRevenue, totalCOGS, grossProfit, netProfit, totalExpenses, accountsReceivable, accountsPayable, chartData };
    }, [sales, purchaseOrders, expenses, stock, blends, roasts, externalRoasts, warehouseLogs]);
    
    if (currentUser.role !== 'Admin') {
        return (
             <div className="p-8 bg-white rounded-lg shadow-md text-center">
                <h1 className="text-2xl font-bold text-red-600">Access Denied</h1>
                <p className="mt-4 text-gray-600">You do not have permission to view this page.</p>
            </div>
        );
    }
    
    return (
        <div className="space-y-8">
            <h1 className="text-3xl font-bold text-brand-brown-900">Financial Dashboard</h1>

            {/* Key Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
                <div className="bg-white p-4 rounded-xl shadow-lg"><p className="text-sm text-gray-500">Total Pemasukan</p><p className="text-2xl font-bold text-green-600">{formatCurrency(financialData.totalRevenue)}</p></div>
                <div className="bg-white p-4 rounded-xl shadow-lg"><p className="text-sm text-gray-500">HPP (COGS)</p><p className="text-2xl font-bold text-red-700">{formatCurrency(financialData.totalCOGS)}</p></div>
                <div className="bg-white p-4 rounded-xl shadow-lg"><p className="text-sm text-gray-500">Laba Kotor</p><p className="text-2xl font-bold text-blue-600">{formatCurrency(financialData.grossProfit)}</p></div>
                <div className="bg-white p-4 rounded-xl shadow-lg"><p className="text-sm text-gray-500">Biaya Operasional</p><p className="text-2xl font-bold text-red-700">{formatCurrency(financialData.totalExpenses)}</p></div>
                <div className="bg-brand-brown-800 text-white p-4 rounded-xl shadow-lg"><p className="text-sm text-brand-brown-100">Laba Bersih</p><p className="text-2xl font-bold">{formatCurrency(financialData.netProfit)}</p></div>
            </div>

             {/* P&L and Debts */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-lg">
                    <h2 className="text-xl font-semibold text-brand-brown-800 mb-4">Laporan Laba Rugi (Ringkasan)</h2>
                     <table className="min-w-full">
                        <tbody>
                            <tr className="border-b"><td className="py-2 text-gray-800">Pemasukan</td><td className="py-2 text-right font-semibold text-green-700">{formatCurrency(financialData.totalRevenue)}</td></tr>
                            <tr className="border-b"><td className="py-2 text-gray-800">(-) HPP</td><td className="py-2 text-right font-semibold text-red-700">({formatCurrency(financialData.totalCOGS)})</td></tr>
                            <tr className="border-b bg-gray-50"><td className="py-2 font-bold text-blue-700">Laba Kotor</td><td className="py-2 text-right font-bold text-blue-700">{formatCurrency(financialData.grossProfit)}</td></tr>
                            <tr className="border-b"><td className="py-2 text-gray-800">(-) Biaya Operasional</td><td className="py-2 text-right font-semibold text-red-700">({formatCurrency(financialData.totalExpenses)})</td></tr>
                            <tr className="bg-green-100"><td className="py-3 font-extrabold text-lg text-green-800">Laba Bersih</td><td className="py-3 text-right font-extrabold text-lg text-green-800">{formatCurrency(financialData.netProfit)}</td></tr>
                        </tbody>
                    </table>
                </div>
                 <div className="space-y-4">
                    <div className="bg-white p-6 rounded-xl shadow-lg"><p className="text-sm text-gray-500">Piutang Usaha (Unpaid)</p><p className="text-2xl font-bold text-green-700">{formatCurrency(financialData.accountsReceivable)}</p></div>
                    <div className="bg-white p-6 rounded-xl shadow-lg"><p className="text-sm text-gray-500">Hutang Usaha (Pending PO)</p><p className="text-2xl font-bold text-red-700">{formatCurrency(financialData.accountsPayable)}</p></div>
                </div>
            </div>

            {/* Chart */}
            <div className="p-6 bg-white rounded-xl shadow-lg">
                <h2 className="text-xl font-semibold text-brand-brown-800 mb-4">Tren Keuangan (Bulanan)</h2>
                <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={financialData.chartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis tickFormatter={(value) => `Rp${(value as number / 1000000)} Jt`} />
                        <Tooltip formatter={(value: number) => formatCurrency(value)} />
                        <Legend />
                        <Line type="monotone" dataKey="Pemasukan" stroke="#16a34a" strokeWidth={2} />
                        <Line type="monotone" dataKey="Pengeluaran" stroke="#dc2626" strokeWidth={2} />
                    </LineChart>
                </ResponsiveContainer>
            </div>
            
             {/* Expenses */}
            <div className="bg-white p-6 rounded-xl shadow-lg">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-semibold text-brand-brown-800">Rincian Biaya Operasional</h2>
                    <button onClick={() => setIsExpenseModalOpen(true)} className="px-4 py-2 bg-brand-brown-600 text-white font-semibold text-sm rounded-lg hover:bg-brand-brown-700">Add Expense</button>
                </div>
                <div className="overflow-x-auto">
                     <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-100">
                            <tr>
                                <th className="px-4 py-2 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Date</th>
                                <th className="px-4 py-2 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Description</th>
                                <th className="px-4 py-2 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Category</th>
                                <th className="px-4 py-2 text-right text-xs font-bold text-gray-600 uppercase tracking-wider">Amount</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {expenses.getAll().map(exp => (
                                <tr key={exp.id}>
                                    <td className="px-4 py-2 text-sm text-gray-800">{exp.date}</td>
                                    <td className="px-4 py-2 text-sm text-gray-800">{exp.description}</td>
                                    <td className="px-4 py-2 text-sm text-gray-800"><span className="px-2 py-1 bg-gray-200 text-gray-700 text-xs rounded-full">{exp.category}</span></td>
                                    <td className="px-4 py-2 text-sm text-right font-semibold text-gray-900">{formatCurrency(exp.amount)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {isExpenseModalOpen && <ExpenseFormModal data={data} onClose={() => setIsExpenseModalOpen(false)} />}
        </div>
    );
};

interface ExpenseFormModalProps {
    data: ReturnType<typeof useMockData>;
    onClose: () => void;
}

const ExpenseFormModal: React.FC<ExpenseFormModalProps> = ({ data, onClose }) => {
    const [formData, setFormData] = useState<Omit<Expense, 'id'>>({
        date: new Date().toISOString().split('T')[0],
        description: '',
        category: ExpenseCategory.OTHER,
        amount: 0,
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if(!formData.description.trim() || formData.amount <= 0) {
            alert('Please provide a valid description and amount.');
            return;
        }
        data.expenses.add(formData);
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center p-4">
            <div className="bg-white rounded-lg shadow-2xl p-8 w-full max-w-lg">
                <h2 className="text-2xl font-bold text-brand-brown-900 mb-6">Add Operational Expense</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <input type="text" placeholder="Description" value={formData.description} onChange={e => setFormData(p => ({...p, description: e.target.value}))} className="w-full p-2 border border-gray-300 rounded-md" required />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <input type="date" value={formData.date} onChange={e => setFormData(p => ({...p, date: e.target.value}))} className="w-full p-2 border border-gray-300 rounded-md" />
                        <input type="number" placeholder="Amount (Rp)" value={formData.amount} onChange={e => setFormData(p => ({...p, amount: parseFloat(e.target.value) || 0}))} className="w-full p-2 border border-gray-300 rounded-md" required />
                    </div>
                    <select value={formData.category} onChange={e => setFormData(p => ({...p, category: e.target.value as ExpenseCategory}))} className="w-full p-2 border border-gray-300 rounded-md">
                        {Object.values(ExpenseCategory).map(cat => <option key={cat} value={cat}>{cat}</option>)}
                    </select>
                    <div className="flex justify-end gap-4 pt-4">
                        <button type="button" onClick={onClose} className="px-5 py-2 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300">Cancel</button>
                        <button type="submit" className="px-5 py-2 bg-brand-brown-700 text-white font-semibold rounded-lg shadow-md hover:bg-brand-brown-800">Save Expense</button>
                    </div>
                </form>
            </div>
        </div>
    );
};


export default FinancialManagement;
