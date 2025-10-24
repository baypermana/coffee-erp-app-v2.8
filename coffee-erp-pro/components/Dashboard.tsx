
import React, { useState, useEffect, useMemo } from 'react';
import { useMockData } from '../hooks/useMockData';
import { getBusinessAnalytics } from '../services/geminiService';
import Card from './common/Card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { POStatus, StockItem, StockType, WarehouseLog } from '../types';

// Icons for cards
// FIX: Removed duplicate `viewBox` attribute.
const InventoryIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-brand-brown-600"><path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>;
const SalesIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-brand-brown-600"><line x1="12" x2="12" y1="2" y2="22"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>;
const POIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-brand-brown-600"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><line x1="10" y1="9" x2="8" y2="9"/></svg>;
const SupplierIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-brand-brown-600"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>;
const ScaleIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-brand-brown-600"><path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h18"/></svg>;
const AlertTriangleIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>;
const TrendArrow = ({ type }: { type: 'positive' | 'negative' }) => {
    if (type === 'positive') {
        return <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="inline mr-1"><path d="M12 5v14M18 11l-6-6-6 6"/></svg>;
    }
    return <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="inline mr-1"><path d="M12 5v14M18 13l-6 6-6-6"/></svg>;
};


const COLORS = ['#8d5437', '#b97a4d', '#c8956f', '#dcbca1'];

interface DashboardProps {
    data: ReturnType<typeof useMockData>;
}

const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
    }).format(value);
};

// Custom Tooltip for Sales Bar Chart
const CustomTooltip = ({ active, payload, label, totalSales }: any) => {
    if (active && payload && payload.length) {
        const data = payload[0].payload;
        const percentage = totalSales > 0 ? (data.amount / totalSales * 100).toFixed(2) : 0;
        return (
            <div className="p-3 bg-white border border-brand-brown-200 rounded-lg shadow-lg">
                <p className="font-bold text-brand-brown-800">{`${label}`}</p>
                <p className="text-sm text-gray-700">{`Sales: ${formatCurrency(data.amount)}`}</p>
                <p className="text-sm text-brand-green-700">{`Contribution: ${percentage}%`}</p>
            </div>
        );
    }
    return null;
};

// Custom Label for Pie Chart
const RADIAN = Math.PI / 180;
const renderCustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }: any) => {
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);

  if (percent < 0.05) return null;

  return (
    <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontWeight="bold" fontSize="14px">
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
};


const Dashboard: React.FC<DashboardProps> = ({ data }) => {
    const [analytics, setAnalytics] = useState<string>('');
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [hiddenSlices, setHiddenSlices] = useState<string[]>([]);

    const { stock, sales, purchaseOrders, suppliers, alertSettings, warehouseLogs } = data;

    const allStock = stock.getAll();
    const allSales = sales.getAll();
    const allPOs = purchaseOrders.getAll();
    const allSuppliers = suppliers.getAll();
    const allAlertSettings = alertSettings.getAll();
    const allWarehouseLogs = warehouseLogs.getAll();
    
    // Trend Analysis Calculation
    const trendData = useMemo(() => {
        const today = new Date();
        const sevenDaysAgo = new Date(new Date().setDate(today.getDate() - 7));
        const fourteenDaysAgo = new Date(new Date().setDate(today.getDate() - 14));

        const salesLast7Days = allSales.filter(s => new Date(s.saleDate) >= sevenDaysAgo);
        const salesPrevious7Days = allSales.filter(s => new Date(s.saleDate) >= fourteenDaysAgo && new Date(s.saleDate) < sevenDaysAgo);
        
        const logsLast7Days = allWarehouseLogs.filter(l => new Date(l.date) >= sevenDaysAgo);
        const greenBeanStockItems = allStock.filter(s => s.type === StockType.GREEN_BEAN);
        const greenBeanStockIds = greenBeanStockItems.map(s => s.id);

        const netStockChangeLast7Days = logsLast7Days
            .filter(l => greenBeanStockIds.includes(l.itemId))
            .reduce((sum, log) => sum + log.change, 0);

        const totalSalesLast7 = salesLast7Days.reduce((sum, s) => sum + s.totalAmount, 0);
        const totalSalesPrev7 = salesPrevious7Days.reduce((sum, s) => sum + s.totalAmount, 0);
        
        const qtySoldLast7 = salesLast7Days.flatMap(s => s.items).reduce((sum, i) => sum + i.quantityKg, 0);
        const qtySoldPrev7 = salesPrevious7Days.flatMap(s => s.items).reduce((sum, i) => sum + i.quantityKg, 0);

        const calcChange = (current: number, previous: number) => {
            if (previous === 0) return current > 0 ? Infinity : 0;
            return ((current - previous) / previous) * 100;
        };

        const salesChange = calcChange(totalSalesLast7, totalSalesPrev7);
        const qtyChange = calcChange(qtySoldLast7, qtySoldPrev7);
        
        return { salesChange, qtyChange, netStockChangeLast7Days };

    }, [allSales, allWarehouseLogs, allStock]);


    const formatTrend = (change: number) => {
        if (change === Infinity) return { text: '+100%+', type: 'positive' as const };
        if (isNaN(change) || change === 0) return { text: 'No change', type: undefined };
        const sign = change > 0 ? '+' : '';
        // FIX: Explicitly type `type` as 'positive' | 'negative' to prevent it being inferred as a generic string.
        const type: 'positive' | 'negative' = change > 0 ? 'positive' : 'negative';
        return { text: `${sign}${change.toFixed(1)}% vs prev 7 days`, type };
    };
    
    const salesTrend = formatTrend(trendData.salesChange);
    const qtyTrend = formatTrend(trendData.qtyChange);
    const stockChangeText = `${trendData.netStockChangeLast7Days > 0 ? '+' : ''}${trendData.netStockChangeLast7Days.toFixed(2)}kg in last 7 days`;
    const stockChangeType = trendData.netStockChangeLast7Days > 0 ? 'positive' : trendData.netStockChangeLast7Days < 0 ? 'negative' : undefined;

    const totalGreenBeanStock = allStock.filter(s => s.type === StockType.GREEN_BEAN).reduce((sum, item) => sum + item.quantityKg, 0);
    const pendingPOs = allPOs.filter(p => p.status === POStatus.PENDING).length;

    const activeAlerts = useMemo(() => {
        return allAlertSettings.map(setting => {
            const totalStockForSetting = allStock
                .filter(item => item.variety === setting.variety && item.type === setting.type)
                .reduce((sum, item) => sum + item.quantityKg, 0);
            
            if (totalStockForSetting <= setting.threshold) {
                return { ...setting, currentStock: totalStockForSetting };
            }
            return null;
        }).filter(Boolean);
    }, [allStock, allAlertSettings]);

    const salesByVarietyAmount: Record<string, number> = allSales.flatMap(s => s.items).reduce((acc, item) => {
        const amount = item.quantityKg * item.pricePerKg;
        acc[item.variety] = (acc[item.variety] || 0) + amount;
        return acc;
    }, {} as Record<string, number>);
    
    const totalSalesValue = Object.values(salesByVarietyAmount).reduce((sum, amount) => sum + amount, 0);
    const salesChartData = Object.entries(salesByVarietyAmount).map(([name, amount]) => ({ name, amount: parseFloat(amount.toFixed(2)) }));
    
    const stockDistributionData = useMemo(() => allStock.filter(s => s.type === StockType.GREEN_BEAN).map(s => ({ name: s.variety, value: s.quantityKg })), [allStock]);
    
    const varietyColors = useMemo(() => {
        const colorMap: Record<string, string> = {};
        stockDistributionData.forEach((item, index) => {
            colorMap[item.name] = COLORS[index % COLORS.length];
        });
        return colorMap;
    }, [stockDistributionData]);

    const activeStockDistributionData = useMemo(() => stockDistributionData.filter(d => !hiddenSlices.includes(d.name)), [stockDistributionData, hiddenSlices]);
    
    const handleLegendClick = (data: any) => {
        const { value } = data;
        setHiddenSlices(prev => 
            prev.includes(value) ? prev.filter(slice => slice !== value) : [...prev, value]
        );
    };
    
    const renderLegendText = (value: string) => (
        <span style={{ color: hiddenSlices.includes(value) ? '#A0A0A0' : '#333' }}>
            {value}
        </span>
    );

    const handleGetAnalytics = async () => {
        setIsLoading(true);
        const result = await getBusinessAnalytics(allStock, allSales, allPOs);
        setAnalytics(result);
        setIsLoading(false);
    };
    
    return (
        <div className="space-y-8">
            <h1 className="text-3xl font-bold text-brand-brown-900">Dashboard</h1>
            
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-5">
                <Card 
                    title="Total Stock (Green Bean)" 
                    value={`${totalGreenBeanStock.toFixed(2)} kg`} 
                    icon={<InventoryIcon />} 
                    change={stockChangeText}
                    changeType={stockChangeType}
                />
                <Card 
                    title="Total Sales (All Time)" 
                    value={formatCurrency(totalSalesValue)} 
                    icon={<SalesIcon />} 
                    change={salesTrend.type ? <><TrendArrow type={salesTrend.type} /> {salesTrend.text}</> : salesTrend.text}
                    changeType={salesTrend.type}
                />
                <Card 
                    title="Quantity Sold (All Time)" 
                    value={`${allSales.flatMap(s => s.items).reduce((sum, i) => sum + i.quantityKg, 0).toFixed(2)} kg`} 
                    icon={<ScaleIcon />} 
                    change={qtyTrend.type ? <><TrendArrow type={qtyTrend.type} /> {qtyTrend.text}</> : qtyTrend.text}
                    changeType={qtyTrend.type}
                />
                <Card title="Pending POs" value={pendingPOs.toString()} icon={<POIcon />} />
                <Card title="Active Suppliers" value={allSuppliers.length.toString()} icon={<SupplierIcon />} />
            </div>

            {activeAlerts.length > 0 && (
                <div className="p-6 bg-red-50 border border-red-200 rounded-xl shadow-lg">
                    <h2 className="text-xl font-semibold text-red-800 mb-4 flex items-center">
                        <AlertTriangleIcon />
                        <span className="ml-2">Low-Stock Alerts</span>
                    </h2>
                    <ul className="space-y-2">
                        {activeAlerts.map(alert => (
                            alert && <li key={alert.id} className="text-red-700">
                                <strong>{alert.variety} ({alert.type}):</strong> Currently at <strong>{alert.currentStock.toFixed(2)}kg</strong>, which is below the <strong>{alert.threshold}kg</strong> threshold.
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
                <div className="p-6 bg-white rounded-xl shadow-lg">
                    <h2 className="text-xl font-semibold text-brand-brown-800 mb-4">Sales by Variety (Rp)</h2>
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={salesChartData}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" />
                            <YAxis tickFormatter={(value) => `Rp${(value as number / 1000000)} Jt`} />
                            <Tooltip 
                                content={<CustomTooltip totalSales={totalSalesValue} />}
                                cursor={{fill: 'rgba(233, 220, 207, 0.5)'}}
                            />
                            <Legend />
                            <Bar dataKey="amount" fill="#8d5437" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
                <div className="p-6 bg-white rounded-xl shadow-lg">
                    <h2 className="text-xl font-semibold text-brand-brown-800 mb-4">Green Bean Stock Distribution</h2>
                    <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                            <Pie 
                                data={activeStockDistributionData} 
                                dataKey="value" 
                                nameKey="name" 
                                cx="50%" 
                                cy="50%" 
                                outerRadius={100} 
                                fill="#8884d8" 
                                labelLine={false}
                                label={renderCustomizedLabel}
                            >
                                {activeStockDistributionData.map((entry) => (
                                    <Cell key={`cell-${entry.name}`} fill={varietyColors[entry.name]} />
                                ))}
                            </Pie>
                            <Tooltip formatter={(value: number) => `${value.toFixed(2)} kg`} />
                            <Legend 
                                verticalAlign="bottom" 
                                wrapperStyle={{paddingTop: '15px'}} 
                                onClick={handleLegendClick}
                                formatter={renderLegendText}
                            />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
            </div>

            <div className="p-6 bg-white rounded-xl shadow-lg">
                <div className="flex flex-col sm:flex-row justify-between sm:items-center mb-4">
                    <h2 className="text-xl font-semibold text-brand-brown-800">AI-Powered Business Analytics</h2>
                    <button onClick={handleGetAnalytics} disabled={isLoading} className="mt-4 sm:mt-0 px-6 py-2 bg-brand-brown-700 text-white font-semibold rounded-lg shadow-md hover:bg-brand-brown-800 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors">
                        {isLoading ? 'Analyzing...' : 'Get Insights'}
                    </button>
                </div>
                {analytics ? (
                    <div className="prose prose-sm max-w-none p-4 bg-brand-brown-50 rounded-lg border border-brand-brown-200" dangerouslySetInnerHTML={{ __html: analytics.replace(/\n/g, '<br />') }}></div>
                ) : (
                    <p className="text-gray-500">Click the button to generate business insights using Gemini AI.</p>
                )}
            </div>
        </div>
    );
};

export default Dashboard;