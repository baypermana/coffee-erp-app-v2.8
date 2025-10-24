import React, { useState, useMemo } from 'react';
import { useMockData } from '../hooks/useMockData';
import { Blend, StockItem, StockType, BeanVariety, RoastProfile, PurchaseOrder, WarehouseLog } from '../types';

interface BlendingFormProps {
    data: ReturnType<typeof useMockData>;
}

const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
    }).format(value);
};

const BlendingForm: React.FC<BlendingFormProps> = ({ data }) => {
    const { blends, stock } = data;
    const [isModalOpen, setIsModalOpen] = useState(false);
    
    const blendList = blends.getAll();
    const roastedBeanStock = stock.getAll().filter(s => s.type === StockType.ROASTED_BEAN && s.quantityKg > 0 && s.variety !== BeanVariety.BLEND);

    const handleSave = () => {
        setIsModalOpen(false);
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold text-brand-brown-900">Coffee Blends</h1>
                <button 
                    onClick={() => setIsModalOpen(true)} 
                    className="px-5 py-2 bg-brand-brown-700 text-white font-semibold rounded-lg shadow-md hover:bg-brand-brown-800 transition-colors"
                    disabled={roastedBeanStock.length < 2}
                >
                    {roastedBeanStock.length < 2 ? 'Need at least 2 roasted varieties' : 'Create New Blend'}
                </button>
            </div>
            
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-brand-brown-200">
                        <thead className="bg-brand-brown-100">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-bold text-brand-brown-700 uppercase">Blend Name</th>
                                <th className="px-6 py-3 text-left text-xs font-bold text-brand-brown-700 uppercase">Components</th>
                                <th className="px-6 py-3 text-left text-xs font-bold text-brand-brown-700 uppercase">Creation Date</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-brand-brown-200">
                            {blendList.map(blend => (
                                <tr key={blend.id} className="hover:bg-brand-brown-50">
                                    <td className="px-6 py-4 font-medium text-brand-brown-900">{blend.name}</td>
                                    <td className="px-6 py-4 text-sm text-gray-600">
                                        {blend.components.map(c => `${c.variety} (${c.percentage}%)`).join(', ')}
                                    </td>
                                    <td className="px-6 py-4 text-sm text-gray-600">{blend.creationDate}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {blendList.length === 0 && <p className="p-4 text-center text-gray-500">No blends created yet.</p>}
                </div>
            </div>
            
            {isModalOpen && <BlendFormModal onSave={handleSave} roastedBeanStock={roastedBeanStock} data={data} onClose={() => setIsModalOpen(false)} />}
        </div>
    );
};

interface BlendFormModalProps {
    onSave: () => void;
    onClose: () => void;
    roastedBeanStock: StockItem[];
    data: ReturnType<typeof useMockData>;
}

const BlendFormModal: React.FC<BlendFormModalProps> = ({ onSave, onClose, roastedBeanStock, data }) => {
    const { stock, warehouseLogs, blends, roasts, purchaseOrders } = data;
    const [name, setName] = useState('');
    const [notes, setNotes] = useState('');
    const [totalBatchSize, setTotalBatchSize] = useState(10);
    const [location, setLocation] = useState('B1');
    const [components, setComponents] = useState<{ stockId: string; variety: BeanVariety; percentage: number; costPerKg: number }[]>([]);

    const allRoasts = roasts.getAll();
    const allPOs = purchaseOrders.getAll();
    const allLogs = warehouseLogs.getAll();

    const calculateRoastedBeanCost = (roastedStockId: string): number => {
        // 1. Find the roast batch ID from the warehouse log for the roasted bean
        const roastLog = allLogs.find(log => log.itemId === roastedStockId && log.change > 0 && log.notes.includes('From roast batch'));
        if (!roastLog) return 0;
        
        const batchIdMatch = roastLog.notes.match(/From roast batch (RB-[\w-]+)/);
        if (!batchIdMatch) return 0;
        const batchId = batchIdMatch[1];
        
        // 2. Find the roast profile
        const roastProfile = allRoasts.find(r => r.batchId === batchId);
        if (!roastProfile) return 0;
        
        // 3. Find the source green bean and its purchase log
        const greenBeanStockId = roastProfile.greenBeanStockId;
        const purchaseLog = allLogs.find(log => log.itemId === greenBeanStockId && log.change > 0 && log.notes.includes('Stock from PO'));
        if (!purchaseLog) return 0;
        const poIdMatch = purchaseLog.notes.match(/Stock from PO #(\w+)/);
        if (!poIdMatch) return 0;
        const poId = poIdMatch[1];

        // 4. Find the PO and the price
        const po = allPOs.find(p => p.id === poId);
        const poItem = po?.items.find(item => item.variety === roastProfile.greenBeanVariety);
        if (!poItem) return 0;
        
        // 5. Calculate cost adjusted for weight loss
        const totalGreenBeanCost = poItem.pricePerKg * roastProfile.greenBeanWeightKg;
        if (roastProfile.roastedWeightKg === 0) return 0; // Avoid division by zero
        const costPerKgRoasted = totalGreenBeanCost / roastProfile.roastedWeightKg;
        
        return costPerKgRoasted;
    };


    const totalPercentage = useMemo(() => components.reduce((sum, c) => sum + (c.percentage || 0), 0), [components]);
    const totalBlendCost = useMemo(() => {
        if (totalPercentage === 0) return 0;
        const weightedCost = components.reduce((sum, c) => sum + (c.costPerKg * (c.percentage / 100)), 0);
        return weightedCost;
    }, [components, totalPercentage]);


    const handleAddComponent = () => {
        setComponents([...components, { stockId: '', variety: BeanVariety.ARABICA, percentage: 0, costPerKg: 0 }]);
    };
    
    const handleComponentChange = (index: number, field: string, value: string | number) => {
        const newComponents = [...components];
        const component = newComponents[index];

        if (field === 'stockId') {
            const selectedStock = roastedBeanStock.find(s => s.id === value);
            if (selectedStock) {
                component.stockId = selectedStock.id;
                component.variety = selectedStock.variety;
                component.costPerKg = calculateRoastedBeanCost(selectedStock.id);
            }
        } else if (field === 'percentage') {
            component.percentage = parseFloat(value as string) || 0;
        }
        setComponents(newComponents);
    };

    const handleRemoveComponent = (index: number) => {
        setComponents(components.filter((_, i) => i !== index));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim()) {
            alert('Blend name is required.');
            return;
        }
        if (totalPercentage !== 100) {
            alert('Total percentage must be exactly 100.');
            return;
        }

        for(const component of components) {
            const stockItem = stock.getById(component.stockId);
            const requiredQty = totalBatchSize * (component.percentage / 100);
            if (!stockItem || stockItem.quantityKg < requiredQty) {
                alert(`Not enough stock for ${component.variety}. Required: ${requiredQty.toFixed(2)}kg, Available: ${stockItem?.quantityKg.toFixed(2) || 0}kg.`);
                return;
            }
        }

        const newBlendData: Omit<Blend, 'id'> = {
            name,
            components,
            totalCostPerKg: totalBlendCost,
            creationDate: new Date().toISOString().split('T')[0],
            notes,
        };

        await blends.add(newBlendData);

        for (const c of components) {
            const stockItem = stock.getById(c.stockId);
            if (stockItem) {
                const qtyToDeduct = totalBatchSize * (c.percentage / 100);
                await stock.update(c.stockId, { quantityKg: stockItem.quantityKg - qtyToDeduct });
                await warehouseLogs.add({
                    date: new Date().toISOString().split('T')[0],
                    itemId: c.stockId,
                    change: -qtyToDeduct,
                    notes: `Used for blend: ${name}`
                });
            }
        }
        
        const newBlendStock = await stock.add({
            type: StockType.ROASTED_BEAN,
            variety: BeanVariety.BLEND,
            quantityKg: totalBatchSize,
            location,
            lastUpdated: new Date().toISOString().split('T')[0]
        });
        await warehouseLogs.add({
             date: new Date().toISOString().split('T')[0],
             itemId: newBlendStock.id,
             change: totalBatchSize,
             notes: `Created blend: ${name} (Batch Size: ${totalBatchSize}kg)`
        });

        onSave();
    };
    
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center p-4">
            <div className="bg-white rounded-lg shadow-2xl p-8 w-full max-w-3xl max-h-[90vh] overflow-y-auto">
                <h2 className="text-2xl font-bold text-brand-brown-900 mb-6">Create New Blend</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <input type="text" placeholder="Blend Name" value={name} onChange={e => setName(e.target.value)} className="p-2 border border-gray-300 rounded-md" required />
                        <input type="number" placeholder="Total Batch Size (kg)" value={totalBatchSize} onChange={e => setTotalBatchSize(parseFloat(e.target.value) || 0)} className="p-2 border border-gray-300 rounded-md" required />
                        <input type="text" placeholder="Storage Location" value={location} onChange={e => setLocation(e.target.value)} className="p-2 border border-gray-300 rounded-md" required />
                    </div>
                    
                    <div className="space-y-2 pt-2">
                        <label className="font-semibold text-gray-700">Components</label>
                        {components.map((comp, index) => (
                            <div key={index} className="grid grid-cols-12 gap-2 items-center">
                                <select value={comp.stockId} onChange={e => handleComponentChange(index, 'stockId', e.target.value)} className="col-span-5 p-2 border border-gray-300 rounded-md">
                                    <option value="">Select component...</option>
                                    {roastedBeanStock.map(s => (
                                        <option key={s.id} value={s.id} disabled={components.some(c => c.stockId === s.id && c.stockId !== comp.stockId)}>
                                            {s.variety} ({s.quantityKg.toFixed(2)}kg)
                                        </option>
                                    ))}
                                </select>
                                <input type="number" placeholder="%" value={comp.percentage} onChange={e => handleComponentChange(index, 'percentage', e.target.value)} className="col-span-2 p-2 border border-gray-300 rounded-md" />
                                <div className="col-span-4 text-sm text-gray-500 truncate">{formatCurrency(comp.costPerKg)}/kg</div>
                                <button type="button" onClick={() => handleRemoveComponent(index)} className="col-span-1 text-red-500 hover:text-red-700 font-bold p-2 rounded-full">&times;</button>
                            </div>
                        ))}
                    </div>
                    <button type="button" onClick={handleAddComponent} className="text-sm text-brand-brown-600 hover:text-brand-brown-800 font-semibold pt-2">+ Add Component</button>
                    
                     <div className="border-t pt-4 mt-4 space-y-2">
                        <div className={`flex justify-between font-bold text-lg ${totalPercentage !== 100 ? 'text-red-600' : 'text-green-600'}`}>
                            <span>Total Percentage:</span>
                            <span>{totalPercentage}%</span>
                        </div>
                        <div className="flex justify-between font-bold text-lg text-brand-brown-900">
                            <span>Final Blend Cost:</span>
                            <span>{formatCurrency(totalBlendCost)} / kg</span>
                        </div>
                    </div>
                    
                    <textarea placeholder="Notes about the blend..." value={notes} onChange={e => setNotes(e.target.value)} rows={2} className="w-full p-2 border border-gray-300 rounded-md" />
                    
                    <div className="flex justify-end gap-4 pt-4">
                        <button type="button" onClick={onClose} className="px-5 py-2 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300">Cancel</button>
                        <button type="submit" className="px-5 py-2 bg-brand-brown-700 text-white font-semibold rounded-lg shadow-md hover:bg-brand-brown-800">Create Blend</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default BlendingForm;