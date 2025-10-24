import React, { useState, useMemo, useEffect } from 'react';
import { useMockData } from '../hooks/useMockData';
import { RoastProfile, StockItem, StockType, BeanVariety } from '../types';

interface RoastingFormProps {
    data: ReturnType<typeof useMockData>;
}

const RoastingForm: React.FC<RoastingFormProps> = ({ data }) => {
    const { roasts, stock } = data;
    const [isFormModalOpen, setIsFormModalOpen] = useState(false);
    const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
    const [selectedRoast, setSelectedRoast] = useState<RoastProfile | null>(null);

    const roastList = roasts.getAll();
    const greenBeanStock = stock.getAll().filter(s => s.type === StockType.GREEN_BEAN && s.quantityKg > 0);

    const handleAddNew = () => {
        setSelectedRoast(null);
        setIsFormModalOpen(true);
    };

    const handleViewDetails = (roast: RoastProfile) => {
        setSelectedRoast(roast);
        setIsDetailsModalOpen(true);
    };

    const handleSave = () => {
        setIsFormModalOpen(false);
        setSelectedRoast(null);
    };
    
    const handleCloseModals = () => {
        setIsFormModalOpen(false);
        setIsDetailsModalOpen(false);
        setSelectedRoast(null);
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold text-brand-brown-900">Roasting Profiles</h1>
                <button onClick={handleAddNew} className="px-5 py-2 bg-brand-brown-700 text-white font-semibold rounded-lg shadow-md hover:bg-brand-brown-800 transition-colors" disabled={greenBeanStock.length === 0}>
                    {greenBeanStock.length === 0 ? 'No Green Beans in Stock' : 'Log New Roast'}
                </button>
            </div>

            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-brand-brown-200">
                        <thead className="bg-brand-brown-100">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-bold text-brand-brown-700 uppercase">Batch ID</th>
                                <th className="px-6 py-3 text-left text-xs font-bold text-brand-brown-700 uppercase">Date</th>
                                <th className="px-6 py-3 text-left text-xs font-bold text-brand-brown-700 uppercase">Variety</th>
                                <th className="px-6 py-3 text-left text-xs font-bold text-brand-brown-700 uppercase">Input (kg)</th>
                                <th className="px-6 py-3 text-left text-xs font-bold text-brand-brown-700 uppercase">Output (kg)</th>
                                <th className="px-6 py-3 text-left text-xs font-bold text-brand-brown-700 uppercase">Roast Time</th>
                                <th className="px-6 py-3 text-right text-xs font-bold text-brand-brown-700 uppercase">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-brand-brown-200">
                            {roastList.map(roast => (
                                <tr key={roast.id} className="hover:bg-brand-brown-50">
                                    <td className="px-6 py-4 text-sm font-medium text-brand-brown-900">{roast.batchId}</td>
                                    <td className="px-6 py-4 text-sm text-gray-600">{roast.roastDate}</td>
                                    <td className="px-6 py-4 text-sm text-gray-600">{roast.greenBeanVariety}</td>
                                    <td className="px-6 py-4 text-sm text-gray-600">{roast.greenBeanWeightKg.toFixed(2)}</td>
                                    <td className="px-6 py-4 text-sm text-gray-600">{roast.roastedWeightKg.toFixed(2)}</td>
                                    <td className="px-6 py-4 text-sm text-gray-600">{(roast.totalRoastTime/60).toFixed(2)} min</td>
                                    <td className="px-6 py-4 text-right text-sm font-medium">
                                        <button onClick={() => handleViewDetails(roast)} className="text-brand-brown-600 hover:text-brand-brown-900">View Details</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                     {roastList.length === 0 && <p className="p-4 text-center text-gray-500">No roasting profiles found.</p>}
                </div>
            </div>
            
            {isFormModalOpen && <RoastFormModal roast={selectedRoast} greenBeanStock={greenBeanStock} onSave={handleSave} onClose={handleCloseModals} data={data}/>}
            {isDetailsModalOpen && selectedRoast && <RoastDetailsModal roast={selectedRoast} onClose={handleCloseModals} />}
        </div>
    );
};

const formatTime = (seconds: number) => {
    const min = Math.floor(seconds / 60);
    const sec = seconds % 60;
    return `${min}:${sec < 10 ? '0' : ''}${sec}`;
};

const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
    }).format(value);
};

// Details Modal
interface RoastDetailsModalProps {
    roast: RoastProfile;
    onClose: () => void;
}
const RoastDetailsModal: React.FC<RoastDetailsModalProps> = ({ roast, onClose }) => {
    const weightLoss = ((roast.greenBeanWeightKg - roast.roastedWeightKg) / roast.greenBeanWeightKg) * 100;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center p-4">
            <div className="bg-white rounded-lg shadow-2xl p-8 w-full max-w-2xl max-h-[90vh] flex flex-col">
                <div className="flex justify-between items-start mb-6">
                    <div>
                        <h2 className="text-2xl font-bold text-brand-brown-900">Roast Details: {roast.batchId}</h2>
                        <p className="text-sm text-gray-500">{roast.roastDate} - {roast.greenBeanVariety}</p>
                    </div>
                    <button type="button" onClick={onClose} className="p-2 -m-2 text-gray-500 hover:text-gray-800 text-3xl leading-none">&times;</button>
                </div>
                
                <div className="flex-grow overflow-y-auto pr-2 space-y-6">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                         <div className="p-3 bg-brand-brown-50 rounded-lg"><dt className="text-sm font-medium text-gray-500">Roaster</dt><dd className="mt-1 text-lg font-semibold text-brand-brown-800">{roast.roasterName}</dd></div>
                         <div className="p-3 bg-brand-brown-50 rounded-lg"><dt className="text-sm font-medium text-gray-500">Ambient Temp</dt><dd className="mt-1 text-lg font-semibold text-brand-brown-800">{roast.ambientTemp}°C</dd></div>
                         <div className="p-3 bg-brand-brown-50 rounded-lg"><dt className="text-sm font-medium text-gray-500">Charge Weight</dt><dd className="mt-1 text-lg font-semibold text-brand-brown-800">{roast.greenBeanWeightKg.toFixed(2)} kg</dd></div>
                         <div className="p-3 bg-brand-brown-50 rounded-lg"><dt className="text-sm font-medium text-gray-500">Roasted Weight</dt><dd className="mt-1 text-lg font-semibold text-brand-brown-800">{roast.roastedWeightKg.toFixed(2)} kg</dd></div>
                    </div>
                    
                    <div>
                        <h3 className="font-semibold text-brand-brown-800 mb-2">Key Milestones</h3>
                        <dl className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                            <div className="p-3 bg-gray-100 rounded-lg"><dt className="text-xs font-medium text-gray-500">Charge Temp</dt><dd className="mt-1 font-semibold text-brand-brown-800">{roast.chargeTemp}°C</dd></div>
                            <div className="p-3 bg-gray-100 rounded-lg"><dt className="text-xs font-medium text-gray-500">Turnaround</dt><dd className="mt-1 font-semibold text-brand-brown-800">{formatTime(roast.turnaroundTime)} @ {roast.turnaroundTemp}°C</dd></div>
                            <div className="p-3 bg-gray-100 rounded-lg"><dt className="text-xs font-medium text-gray-500">Drying End</dt><dd className="mt-1 font-semibold text-brand-brown-800">{formatTime(roast.dryingPhaseEndTime)}</dd></div>
                            <div className="p-3 bg-gray-100 rounded-lg"><dt className="text-xs font-medium text-gray-500">First Crack</dt><dd className="mt-1 font-semibold text-brand-brown-800">{formatTime(roast.firstCrackTime)}</dd></div>
                        </dl>
                    </div>

                    <div>
                        <h3 className="font-semibold text-brand-brown-800 mb-2">Post-Roast Metrics</h3>
                        <dl className="grid grid-cols-2 md:grid-cols-5 gap-4 text-center">
                            <div className="p-3 bg-blue-50 rounded-lg"><dt className="text-xs font-medium text-blue-500">Total Time</dt><dd className="mt-1 font-semibold text-blue-800">{formatTime(roast.totalRoastTime)}</dd></div>
                            <div className="p-3 bg-blue-50 rounded-lg"><dt className="text-xs font-medium text-blue-500">Drop Temp</dt><dd className="mt-1 font-semibold text-blue-800">{roast.dropTemp}°C</dd></div>
                            <div className="p-3 bg-blue-50 rounded-lg"><dt className="text-xs font-medium text-blue-500">Dev. Time</dt><dd className="mt-1 font-semibold text-blue-800">{formatTime(roast.developmentTime)}</dd></div>
                            <div className="p-3 bg-blue-50 rounded-lg"><dt className="text-xs font-medium text-blue-500">Weight Loss</dt><dd className="mt-1 font-semibold text-blue-800">{weightLoss.toFixed(2)}%</dd></div>
                            <div className="p-3 bg-green-50 rounded-lg"><dt className="text-xs font-medium text-green-500">Roasting Cost</dt><dd className="mt-1 font-semibold text-green-800">{formatCurrency(roast.internalRoastingCostPerKg)}/kg</dd></div>
                        </dl>
                    </div>

                     <div>
                        <h3 className="font-semibold text-brand-brown-800 mb-2">Notes</h3>
                        <p className="text-sm text-gray-700 bg-gray-50 p-3 rounded-lg border">{roast.notes || 'No notes for this roast.'}</p>
                    </div>
                </div>

                <div className="flex justify-end pt-6 mt-auto border-t">
                    <button type="button" onClick={onClose} className="px-5 py-2 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300">Close</button>
                </div>
            </div>
        </div>
    );
};


// Form Modal
interface RoastFormModalProps {
    roast: RoastProfile | null;
    greenBeanStock: StockItem[];
    onSave: () => void;
    onClose: () => void;
    data: ReturnType<typeof useMockData>;
}

const RoastFormModal: React.FC<RoastFormModalProps> = ({ roast, greenBeanStock, onSave, onClose, data }) => {
    const { stock, warehouseLogs, roasts } = data;
    const [greenBeanStockId, setGreenBeanStockId] = useState(roast?.greenBeanStockId || '');
    const selectedStockItem = useMemo(() => greenBeanStock.find(s => s.id === greenBeanStockId), [greenBeanStockId, greenBeanStock]);

    const [formData, setFormData] = useState<Omit<RoastProfile, 'id' | 'batchId' | 'greenBeanVariety' | 'greenBeanStockId' | 'developmentTime'>>({
        roastDate: roast?.roastDate || new Date().toISOString().split('T')[0],
        roasterName: roast?.roasterName || 'Admin',
        ambientTemp: roast?.ambientTemp || 20,
        greenBeanWeightKg: roast?.greenBeanWeightKg || 0,
        chargeTemp: roast?.chargeTemp || 200,
        turnaroundTime: roast?.turnaroundTime || 90,
        turnaroundTemp: roast?.turnaroundTemp || 85,
        dryingPhaseEndTime: roast?.dryingPhaseEndTime || 300,
        firstCrackTime: roast?.firstCrackTime || 540,
        totalRoastTime: roast?.totalRoastTime || 720,
        dropTemp: roast?.dropTemp || 215,
        roastedWeightKg: roast?.roastedWeightKg || 0,
        colorScore: roast?.colorScore || 'Agtron 95',
        internalRoastingCostPerKg: roast?.internalRoastingCostPerKg || 15000,
        notes: roast?.notes || '',
    });

    const [roastedBeanLocation, setRoastedBeanLocation] = useState('R1');
    
    const weightLoss = useMemo(() => {
        if (formData.greenBeanWeightKg > 0 && formData.roastedWeightKg >= 0 && formData.roastedWeightKg <= formData.greenBeanWeightKg) {
            return ((formData.greenBeanWeightKg - formData.roastedWeightKg) / formData.greenBeanWeightKg) * 100;
        }
        return 0;
    }, [formData.greenBeanWeightKg, formData.roastedWeightKg]);
    
    const developmentTime = useMemo(() => {
        if (formData.totalRoastTime > 0 && formData.firstCrackTime > 0 && formData.totalRoastTime > formData.firstCrackTime) {
            return formData.totalRoastTime - formData.firstCrackTime;
        }
        return 0;
    }, [formData.totalRoastTime, formData.firstCrackTime]);

    const handleStockSelectionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const id = e.target.value;
        setGreenBeanStockId(id);
        const selected = greenBeanStock.find(s => s.id === id);
        if (selected) {
            setFormData(prev => ({...prev, greenBeanWeightKg: selected.quantityKg}));
        }
    }
    
    const handleNumberChange = (field: keyof typeof formData, value: string) => {
        setFormData(prev => ({ ...prev, [field]: parseFloat(value) || 0 }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedStockItem || formData.greenBeanWeightKg <= 0 || formData.greenBeanWeightKg > selectedStockItem.quantityKg) {
            alert('Invalid green bean selection or weight is greater than available stock.');
            return;
        }
        if (formData.roastedWeightKg > formData.greenBeanWeightKg) {
            alert('Roasted weight cannot be greater than green bean weight.');
            return;
        }

        const newRoastProfileData: Omit<RoastProfile, 'id'> = {
            ...formData,
            batchId: `RB-${Date.now()}`,
            greenBeanStockId: selectedStockItem.id,
            greenBeanVariety: selectedStockItem.variety,
            developmentTime: developmentTime,
        };

        // 1. Deduct Green Bean Stock
        await stock.update(selectedStockItem.id, { quantityKg: selectedStockItem.quantityKg - formData.greenBeanWeightKg });
        await warehouseLogs.add({ date: new Date().toISOString().split('T')[0], itemId: selectedStockItem.id, change: -formData.greenBeanWeightKg, notes: `Used for roast batch ${newRoastProfileData.batchId}` });

        // 2. Add/Update Roasted Bean Stock
        const existingRoastedStock = stock.getAll().find(s => s.type === StockType.ROASTED_BEAN && s.variety === selectedStockItem.variety && s.location === roastedBeanLocation);
        let roastedStockItemId = '';
        if (existingRoastedStock) {
            roastedStockItemId = existingRoastedStock.id;
            await stock.update(existingRoastedStock.id, { quantityKg: existingRoastedStock.quantityKg + formData.roastedWeightKg });
        } else {
            const newStock = await stock.add({ type: StockType.ROASTED_BEAN, variety: selectedStockItem.variety, quantityKg: formData.roastedWeightKg, location: roastedBeanLocation, lastUpdated: new Date().toISOString().split('T')[0] });
            roastedStockItemId = newStock.id;
        }
        await warehouseLogs.add({ date: new Date().toISOString().split('T')[0], itemId: roastedStockItemId, change: formData.roastedWeightKg, notes: `From roast batch ${newRoastProfileData.batchId}` });
        
        await roasts.add(newRoastProfileData);
        onSave();
    };
    
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center p-4">
            <div className="bg-white rounded-lg shadow-2xl p-8 w-full max-w-3xl max-h-[90vh] overflow-y-auto">
                <h2 className="text-2xl font-bold text-brand-brown-900 mb-6">{roast ? 'Edit' : 'Log New'} Roast Profile</h2>
                <form onSubmit={handleSubmit} className="space-y-6">
                     <div>
                        <label className="block text-sm font-medium text-gray-700">Source Green Bean Batch</label>
                        <select value={greenBeanStockId} onChange={handleStockSelectionChange} className="mt-1 block w-full p-2 border border-gray-300 rounded-md" required>
                           <option value="">Select a batch...</option>
                            {greenBeanStock.map(s => <option key={s.id} value={s.id}>{s.variety} - {s.quantityKg.toFixed(2)}kg in {s.location} (ID: {s.id})</option>)}
                        </select>
                    </div>

                    <fieldset className="border p-4 rounded-lg">
                        <legend className="px-2 font-semibold text-brand-brown-800">Pre-Roast</legend>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div><label className="block text-sm font-medium text-gray-700">Roaster</label><input type="text" value={formData.roasterName} onChange={e => setFormData(p => ({...p, roasterName: e.target.value}))} className="mt-1 block w-full p-2 border border-gray-300 rounded-md" /></div>
                            <div><label className="block text-sm font-medium text-gray-700">Ambient Temp (°C)</label><input type="number" value={formData.ambientTemp} onChange={e => handleNumberChange('ambientTemp', e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md" /></div>
                            <div><label className="block text-sm font-medium text-gray-700">Charge Weight (kg)</label><input type="number" step="0.01" value={formData.greenBeanWeightKg} max={selectedStockItem?.quantityKg} onChange={e => handleNumberChange('greenBeanWeightKg', e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md" /></div>
                            <div><label className="block text-sm font-medium text-gray-700">Charge Temp (°C)</label><input type="number" value={formData.chargeTemp} onChange={e => handleNumberChange('chargeTemp', e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md" /></div>
                        </div>
                    </fieldset>

                    <fieldset className="border p-4 rounded-lg">
                        <legend className="px-2 font-semibold text-brand-brown-800">Roast Milestones</legend>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                             <div><label className="block text-sm font-medium text-gray-700">Turnaround Time (s)</label><input type="number" value={formData.turnaroundTime} onChange={e => handleNumberChange('turnaroundTime', e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md" /></div>
                             <div><label className="block text-sm font-medium text-gray-700">Turnaround Temp (°C)</label><input type="number" value={formData.turnaroundTemp} onChange={e => handleNumberChange('turnaroundTemp', e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md" /></div>
                             <div><label className="block text-sm font-medium text-gray-700">Drying End (s)</label><input type="number" value={formData.dryingPhaseEndTime} onChange={e => handleNumberChange('dryingPhaseEndTime', e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md" /></div>
                             <div><label className="block text-sm font-medium text-gray-700">First Crack (s)</label><input type="number" value={formData.firstCrackTime} onChange={e => handleNumberChange('firstCrackTime', e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md" /></div>
                        </div>
                    </fieldset>

                    <fieldset className="border p-4 rounded-lg">
                        <legend className="px-2 font-semibold text-brand-brown-800">Post-Roast</legend>
                         <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                            <div><label className="block text-sm font-medium text-gray-700">Total Time (s)</label><input type="number" value={formData.totalRoastTime} onChange={e => handleNumberChange('totalRoastTime', e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md" /></div>
                            <div><label className="block text-sm font-medium text-gray-700">Drop Temp (°C)</label><input type="number" value={formData.dropTemp} onChange={e => handleNumberChange('dropTemp', e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md" /></div>
                            <div><label className="block text-sm font-medium text-gray-700">Roasted Weight (kg)</label><input type="number" step="0.01" value={formData.roastedWeightKg} onChange={e => handleNumberChange('roastedWeightKg', e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md" /></div>
                            <div><label className="block text-sm font-medium text-gray-700">Color Score</label><input type="text" value={formData.colorScore} onChange={e => setFormData(p => ({...p, colorScore: e.target.value}))} className="mt-1 block w-full p-2 border border-gray-300 rounded-md" /></div>
                            <div><label className="block text-sm font-medium text-gray-700">Roasting Cost / kg</label><input type="number" value={formData.internalRoastingCostPerKg} onChange={e => handleNumberChange('internalRoastingCostPerKg', e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md" placeholder="e.g., 15000" /></div>
                            <div><label className="block text-sm font-medium text-gray-700">Roasted Bean Location</label><input type="text" value={roastedBeanLocation} onChange={e => setRoastedBeanLocation(e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md" placeholder="e.g., R1" required /></div>
                        </div>
                    </fieldset>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-center">
                         <div className="p-3 bg-brand-brown-50 rounded-lg"><dt className="text-sm font-medium text-gray-500">Calculated Weight Loss</dt><dd className="mt-1 text-lg font-semibold text-brand-brown-800">{weightLoss.toFixed(2)}%</dd></div>
                         <div className="p-3 bg-brand-brown-50 rounded-lg"><dt className="text-sm font-medium text-gray-500">Calculated Dev. Time</dt><dd className="mt-1 text-lg font-semibold text-brand-brown-800">{formatTime(developmentTime)}</dd></div>
                    </div>
                     
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Notes</label>
                        <textarea value={formData.notes} onChange={e => setFormData(p => ({...p, notes: e.target.value}))} rows={3} className="mt-1 block w-full p-2 border border-gray-300 rounded-md"></textarea>
                    </div>

                    <div className="flex justify-end gap-4 pt-4">
                        <button type="button" onClick={onClose} className="px-5 py-2 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300">Cancel</button>
                        <button type="submit" className="px-5 py-2 bg-brand-brown-700 text-white font-semibold rounded-lg shadow-md hover:bg-brand-brown-800">Save Roast</button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default RoastingForm;