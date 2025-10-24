import React, { useState, useMemo, useEffect } from 'react';
import { useMockData } from '../hooks/useMockData';
import { ExternalRoastLog, StockItem, StockType, BeanVariety } from '../types';

interface ExternalRoastingProps {
    data: ReturnType<typeof useMockData>;
}

const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
    }).format(value);
};

const ExternalRoasting: React.FC<ExternalRoastingProps> = ({ data }) => {
    const { externalRoasts, stock } = data;
    const [isModalOpen, setIsModalOpen] = useState(false);

    const logList = useMemo(() => externalRoasts.getAll(), [externalRoasts.getAll]);
    const greenBeanStock = useMemo(() => stock.getAll().filter(s => s.type === StockType.GREEN_BEAN && s.quantityKg > 0), [stock.getAll]);

    const handleSave = () => {
        setIsModalOpen(false);
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold text-brand-brown-900">External Roasting Logs</h1>
                <button 
                    onClick={() => setIsModalOpen(true)} 
                    className="px-5 py-2 bg-brand-brown-700 text-white font-semibold rounded-lg shadow-md hover:bg-brand-brown-800 transition-colors"
                    disabled={greenBeanStock.length === 0}
                >
                    {greenBeanStock.length === 0 ? 'No Green Beans in Stock' : 'Log External Roast'}
                </button>
            </div>

            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-brand-brown-200">
                        <thead className="bg-brand-brown-100">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-bold text-brand-brown-700 uppercase">Roastery Name</th>
                                <th className="px-6 py-3 text-left text-xs font-bold text-brand-brown-700 uppercase">Date Sent</th>
                                <th className="px-6 py-3 text-left text-xs font-bold text-brand-brown-700 uppercase">Date Received</th>
                                <th className="px-6 py-3 text-left text-xs font-bold text-brand-brown-700 uppercase">Weight Sent (kg)</th>
                                <th className="px-6 py-3 text-left text-xs font-bold text-brand-brown-700 uppercase">Weight Received (kg)</th>
                                <th className="px-6 py-3 text-left text-xs font-bold text-brand-brown-700 uppercase">Total Cost</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-brand-brown-200">
                            {logList.map(log => {
                                const totalCost = log.roastingCostPerKg * log.greenBeanWeightSentKg;
                                return (
                                <tr key={log.id} className="hover:bg-brand-brown-50">
                                    <td className="px-6 py-4 font-medium text-brand-brown-900">{log.roasteryName}</td>
                                    <td className="px-6 py-4 text-sm text-gray-600">{log.dateSent}</td>
                                    <td className="px-6 py-4 text-sm text-gray-600">{log.dateReceived}</td>
                                    <td className="px-6 py-4 text-sm text-gray-600">{log.greenBeanWeightSentKg.toFixed(2)}</td>
                                    <td className="px-6 py-4 text-sm text-gray-600">{log.roastedBeanWeightReceivedKg.toFixed(2)}</td>
                                    <td className="px-6 py-4 text-sm font-semibold text-brand-brown-800">{formatCurrency(totalCost)}</td>
                                </tr>
                            )})}
                        </tbody>
                    </table>
                    {logList.length === 0 && <p className="p-4 text-center text-gray-500">No external roasting logs found.</p>}
                </div>
            </div>
            
            {isModalOpen && <ExternalRoastFormModal onSave={handleSave} greenBeanStock={greenBeanStock} data={data} onClose={() => setIsModalOpen(false)} />}
        </div>
    );
};

interface ExternalRoastFormModalProps {
    onSave: () => void;
    onClose: () => void;
    greenBeanStock: StockItem[];
    data: ReturnType<typeof useMockData>;
}

const ExternalRoastFormModal: React.FC<ExternalRoastFormModalProps> = ({ onSave, onClose, greenBeanStock, data }) => {
    const { stock, warehouseLogs, externalRoasts } = data;
    const [formData, setFormData] = useState<Omit<ExternalRoastLog, 'id' | 'greenBeanVariety'>>({
        roasteryName: '',
        dateSent: new Date().toISOString().split('T')[0],
        dateReceived: new Date().toISOString().split('T')[0],
        greenBeanStockId: '',
        greenBeanWeightSentKg: 0,
        roastedBeanWeightReceivedKg: 0,
        roastingCostPerKg: 0,
        notes: ''
    });
    
    const [roastedBeanLocation, setRoastedBeanLocation] = useState('R-EXT');
    const selectedStockItem = useMemo(() => greenBeanStock.find(s => s.id === formData.greenBeanStockId), [formData.greenBeanStockId, greenBeanStock]);

    const totalCost = useMemo(() => formData.roastingCostPerKg * formData.greenBeanWeightSentKg, [formData.roastingCostPerKg, formData.greenBeanWeightSentKg]);
    const weightLoss = useMemo(() => {
        if (formData.greenBeanWeightSentKg > 0 && formData.roastedBeanWeightReceivedKg > 0) {
            return ((formData.greenBeanWeightSentKg - formData.roastedBeanWeightReceivedKg) / formData.greenBeanWeightSentKg) * 100;
        }
        return 0;
    }, [formData.greenBeanWeightSentKg, formData.roastedBeanWeightReceivedKg]);

    const handleStockSelectionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const id = e.target.value;
        const selected = greenBeanStock.find(s => s.id === id);
        if (selected) {
             setFormData(prev => ({ ...prev, greenBeanStockId: id, greenBeanWeightSentKg: selected.quantityKg }));
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedStockItem || formData.greenBeanWeightSentKg <= 0 || formData.greenBeanWeightSentKg > selectedStockItem.quantityKg) {
            alert('Invalid green bean selection or weight is greater than available stock.');
            return;
        }
        if (formData.roastedBeanWeightReceivedKg > formData.greenBeanWeightSentKg) {
            alert('Roasted weight cannot be greater than green bean weight sent.');
            return;
        }
        if (!formData.roasteryName.trim()) {
            alert('Roastery Name is required.');
            return;
        }

        const logData: Omit<ExternalRoastLog, 'id'> = {
            ...formData,
            greenBeanVariety: selectedStockItem.variety,
        };
        
        // 1. Deduct Green Bean Stock
        await stock.update(selectedStockItem.id, { quantityKg: selectedStockItem.quantityKg - formData.greenBeanWeightSentKg });
        await warehouseLogs.add({ date: new Date().toISOString().split('T')[0], itemId: selectedStockItem.id, change: -formData.greenBeanWeightSentKg, notes: `Sent to external roastery: ${formData.roasteryName}` });

        // 2. Add/Update Roasted Bean Stock
        const existingRoastedStock = stock.getAll().find(s => s.type === StockType.ROASTED_BEAN && s.variety === selectedStockItem.variety && s.location === roastedBeanLocation);
        let roastedStockItemId = '';
        if (existingRoastedStock) {
            roastedStockItemId = existingRoastedStock.id;
            await stock.update(existingRoastedStock.id, { quantityKg: existingRoastedStock.quantityKg + formData.roastedBeanWeightReceivedKg });
        } else {
            const newStock = await stock.add({ type: StockType.ROASTED_BEAN, variety: selectedStockItem.variety, quantityKg: formData.roastedBeanWeightReceivedKg, location: roastedBeanLocation, lastUpdated: new Date().toISOString().split('T')[0] });
            roastedStockItemId = newStock.id;
        }
        await warehouseLogs.add({ date: new Date().toISOString().split('T')[0], itemId: roastedStockItemId, change: formData.roastedBeanWeightReceivedKg, notes: `Received from external roastery: ${formData.roasteryName}` });
        
        await externalRoasts.add(logData);
        onSave();
    };
    
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        const isNumber = e.target.type === 'number';
        setFormData(prev => ({ ...prev, [name]: isNumber ? parseFloat(value) || 0 : value }));
    }

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center p-4">
            <div className="bg-white rounded-lg shadow-2xl p-8 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                <h2 className="text-2xl font-bold text-brand-brown-900 mb-6">Log External Roast</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <input type="text" name="roasteryName" placeholder="Roastery Name" onChange={handleChange} className="w-full p-2 border border-gray-300 rounded-md" required />
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Date Sent</label>
                            <input type="date" name="dateSent" value={formData.dateSent} onChange={handleChange} className="mt-1 w-full p-2 border border-gray-300 rounded-md" required />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Date Received</label>
                            <input type="date" name="dateReceived" value={formData.dateReceived} onChange={handleChange} className="mt-1 w-full p-2 border border-gray-300 rounded-md" required />
                        </div>
                    </div>
                    
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Source Green Bean Batch</label>
                        <select name="greenBeanStockId" value={formData.greenBeanStockId} onChange={handleStockSelectionChange} className="mt-1 block w-full p-2 border border-gray-300 rounded-md" required>
                           <option value="">Select a batch...</option>
                            {greenBeanStock.map(s => <option key={s.id} value={s.id}>{s.variety} - {s.quantityKg.toFixed(2)}kg in {s.location} (ID: {s.id})</option>)}
                        </select>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         <div>
                            <label className="block text-sm font-medium text-gray-700">Weight Sent (kg)</label>
                            <input type="number" name="greenBeanWeightSentKg" step="0.01" value={formData.greenBeanWeightSentKg} max={selectedStockItem?.quantityKg} onChange={handleChange} className="mt-1 block w-full p-2 border border-gray-300 rounded-md" required />
                        </div>
                         <div>
                            <label className="block text-sm font-medium text-gray-700">Weight Received (kg)</label>
                            <input type="number" name="roastedBeanWeightReceivedKg" step="0.01" value={formData.roastedBeanWeightReceivedKg} onChange={handleChange} className="mt-1 block w-full p-2 border border-gray-300 rounded-md" required />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Roasting Cost / kg (Rp)</label>
                            <input type="number" name="roastingCostPerKg" value={formData.roastingCostPerKg} onChange={handleChange} className="mt-1 block w-full p-2 border border-gray-300 rounded-md" required />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Roasted Bean Location</label>
                            <input type="text" value={roastedBeanLocation} onChange={e => setRoastedBeanLocation(e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md" required />
                        </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-center border-t pt-4 mt-4">
                         <div className="p-3 bg-brand-brown-50 rounded-lg"><dt className="text-sm font-medium text-gray-500">Weight Loss</dt><dd className="mt-1 text-lg font-semibold text-brand-brown-800">{weightLoss.toFixed(2)}%</dd></div>
                         <div className="p-3 bg-brand-brown-50 rounded-lg"><dt className="text-sm font-medium text-gray-500">Total Roasting Cost</dt><dd className="mt-1 text-lg font-semibold text-brand-brown-800">{formatCurrency(totalCost)}</dd></div>
                    </div>
                    
                    <textarea name="notes" placeholder="Notes..." value={formData.notes} onChange={handleChange} rows={2} className="w-full p-2 border border-gray-300 rounded-md" />

                    <div className="flex justify-end gap-4 pt-4">
                        <button type="button" onClick={onClose} className="px-5 py-2 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300">Cancel</button>
                        <button type="submit" className="px-5 py-2 bg-brand-brown-700 text-white font-semibold rounded-lg shadow-md hover:bg-brand-brown-800">Save Log</button>
                    </div>
                </form>
            </div>
        </div>
    );
};


export default ExternalRoasting;