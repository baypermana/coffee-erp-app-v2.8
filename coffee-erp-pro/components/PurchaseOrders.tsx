
import React, { useState, useMemo } from 'react';
import { useMockData } from '../hooks/useMockData';
import { PurchaseOrder, POStatus, BeanVariety, Supplier } from '../types';

interface PurchaseOrdersProps {
    data: ReturnType<typeof useMockData>;
}

const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
    }).format(value);
};

const getStatusColor = (status: POStatus) => {
    switch (status) {
        case POStatus.PENDING: return 'bg-yellow-100 text-yellow-800';
        case POStatus.APPROVED: return 'bg-blue-100 text-blue-800';
        case POStatus.COMPLETED: return 'bg-green-100 text-green-800';
        case POStatus.REJECTED: return 'bg-red-100 text-red-800';
        default: return 'bg-gray-100 text-gray-800';
    }
};

const PurchaseOrders: React.FC<PurchaseOrdersProps> = ({ data }) => {
    const { purchaseOrders, suppliers } = data;
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingPO, setEditingPO] = useState<PurchaseOrder | null>(null);

    const pos = purchaseOrders.getAll();
    const supplierList = suppliers.getAll();
    
    const supplierMap = useMemo(() => 
        supplierList.reduce((acc, sup) => {
            acc[sup.id] = sup.name;
            return acc;
        }, {} as Record<string, string>), 
    [supplierList]);

    const handleAddNew = () => {
        setEditingPO(null);
        setIsModalOpen(true);
    };

    const handleEdit = (po: PurchaseOrder) => {
        setEditingPO(po);
        setIsModalOpen(true);
    };
    
    const handleDelete = (id: string) => {
        if(window.confirm('Are you sure you want to delete this purchase order?')) {
            purchaseOrders.remove(id);
        }
    }

    const handleSave = (poData: Omit<PurchaseOrder, 'id'>) => {
        if (editingPO) {
            purchaseOrders.update(editingPO.id, poData);
        } else {
            purchaseOrders.add(poData);
        }
        setIsModalOpen(false);
        setEditingPO(null);
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold text-brand-brown-900">Purchase Orders</h1>
                <button onClick={handleAddNew} className="px-5 py-2 bg-brand-brown-700 text-white font-semibold rounded-lg shadow-md hover:bg-brand-brown-800 transition-colors">
                    Add New PO
                </button>
            </div>

            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-brand-brown-200">
                        <thead className="bg-brand-brown-100">
                            <tr>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-bold text-brand-brown-700 uppercase tracking-wider">Order ID</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-bold text-brand-brown-700 uppercase tracking-wider">Supplier</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-bold text-brand-brown-700 uppercase tracking-wider">Order Date</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-bold text-brand-brown-700 uppercase tracking-wider">Total Value</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-bold text-brand-brown-700 uppercase tracking-wider">Status</th>
                                <th scope="col" className="px-6 py-3 text-right text-xs font-bold text-brand-brown-700 uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-brand-brown-200">
                            {pos.map((po) => {
                                const totalValue = po.items.reduce((sum, item) => sum + item.quantityKg * item.pricePerKg, 0);
                                return (
                                <tr key={po.id} className="hover:bg-brand-brown-50">
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-brand-brown-900">#{po.id.slice(0, 5)}...</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{supplierMap[po.supplierId] || 'Unknown'}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{po.orderDate}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 font-semibold">{formatCurrency(totalValue)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(po.status)}`}>
                                            {po.status}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                        <button onClick={() => handleEdit(po)} className="text-brand-brown-600 hover:text-brand-brown-900 mr-4">Edit</button>
                                        <button onClick={() => handleDelete(po.id)} className="text-red-600 hover:text-red-900">Delete</button>
                                    </td>
                                </tr>
                            )})}
                        </tbody>
                    </table>
                </div>
            </div>
            
            {isModalOpen && <POFormModal po={editingPO} suppliers={supplierList} onSave={handleSave} onClose={() => setIsModalOpen(false)} />}
        </div>
    );
};

interface POFormModalProps {
    po: PurchaseOrder | null;
    suppliers: Supplier[];
    onSave: (data: Omit<PurchaseOrder, 'id'>) => void;
    onClose: () => void;
}

const POFormModal: React.FC<POFormModalProps> = ({ po, suppliers, onSave, onClose }) => {
    const [formData, setFormData] = useState({
        supplierId: po?.supplierId || '',
        orderDate: po?.orderDate || new Date().toISOString().split('T')[0],
        expectedDeliveryDate: po?.expectedDeliveryDate || '',
        items: po?.items || [{ variety: BeanVariety.ARABICA, quantityKg: 0, pricePerKg: 0 }],
        status: po?.status || POStatus.PENDING,
    });
    
    const grandTotal = useMemo(() => formData.items.reduce((sum, item) => sum + (item.quantityKg || 0) * (item.pricePerKg || 0), 0), [formData.items]);

    const handleItemChange = (index: number, field: keyof typeof formData.items[0], value: any) => {
        const newItems = [...formData.items];
        (newItems[index] as any)[field] = value;
        setFormData(prev => ({...prev, items: newItems}));
    }

    const addItem = () => {
        setFormData(prev => ({ ...prev, items: [...prev.items, { variety: BeanVariety.ARABICA, quantityKg: 0, pricePerKg: 0 }]}));
    }
    
    const removeItem = (index: number) => {
        const newItems = formData.items.filter((_, i) => i !== index);
        setFormData(prev => ({...prev, items: newItems}));
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formData);
    }
    
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center">
            <div className="bg-white rounded-lg shadow-2xl p-8 w-full max-w-3xl max-h-[90vh] overflow-y-auto">
                <h2 className="text-2xl font-bold text-brand-brown-900 mb-6">{po ? 'Edit' : 'Create'} Purchase Order</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Form fields here */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Supplier</label>
                        <select value={formData.supplierId} onChange={(e) => setFormData({...formData, supplierId: e.target.value})} className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-brand-brown-500 focus:border-brand-brown-500">
                           <option value="">Select a supplier</option>
                            {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </select>
                    </div>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Order Date</label>
                            <input type="date" value={formData.orderDate} onChange={(e) => setFormData({...formData, orderDate: e.target.value})} className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Expected Delivery</label>
                            <input type="date" value={formData.expectedDeliveryDate} onChange={(e) => setFormData({...formData, expectedDeliveryDate: e.target.value})} className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm" />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Items</label>
                        {formData.items.map((item, index) => (
                            <div key={index} className="grid grid-cols-12 gap-2 mb-2 items-center">
                                <select value={item.variety} onChange={e => handleItemChange(index, 'variety', e.target.value as BeanVariety)} className="col-span-3 p-2 border border-gray-300 rounded-md">
                                    {Object.values(BeanVariety).filter(v => v !== BeanVariety.BLEND).map(v => <option key={v} value={v}>{v}</option>)}
                                </select>
                                <input type="number" placeholder="Qty (kg)" value={item.quantityKg} onChange={e => handleItemChange(index, 'quantityKg', parseFloat(e.target.value))} className="col-span-2 p-2 border border-gray-300 rounded-md" />
                                <input type="number" placeholder="Harga/kg (Rp)" value={item.pricePerKg} onChange={e => handleItemChange(index, 'pricePerKg', parseFloat(e.target.value))} className="col-span-3 p-2 border border-gray-300 rounded-md" />
                                <div className="col-span-3 text-sm text-gray-600 font-medium truncate">{formatCurrency((item.quantityKg || 0) * (item.pricePerKg || 0))}</div>
                                <button type="button" onClick={() => removeItem(index)} className="col-span-1 text-red-500 hover:text-red-700 font-bold">&times;</button>
                            </div>
                        ))}
                        <button type="button" onClick={addItem} className="text-sm text-brand-brown-600 hover:text-brand-brown-800 font-semibold">+ Add Item</button>
                    </div>

                    <div className="text-right font-bold text-xl text-brand-brown-900 pt-2 border-t mt-4">
                        Grand Total: {formatCurrency(grandTotal)}
                    </div>

                     <div>
                        <label className="block text-sm font-medium text-gray-700">Status</label>
                        <select value={formData.status} onChange={(e) => setFormData({...formData, status: e.target.value as POStatus})} className="mt-1 block w-full p-2 border border-gray-300 rounded-md">
                            {Object.values(POStatus).map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                    </div>
                    <div className="flex justify-end gap-4 pt-4">
                        <button type="button" onClick={onClose} className="px-5 py-2 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300">Cancel</button>
                        <button type="submit" className="px-5 py-2 bg-brand-brown-700 text-white font-semibold rounded-lg shadow-md hover:bg-brand-brown-800">Save</button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default PurchaseOrders;