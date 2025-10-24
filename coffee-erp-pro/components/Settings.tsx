
import React, { useRef } from 'react';

const ExportIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>;
const ImportIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 5 17 10"/><line x1="12" y1="5" x2="12" y2="15"/></svg>;

const Settings: React.FC = () => {
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleExportData = () => {
        try {
            const backupData: Record<string, any> = {};
            const keys = Object.keys(localStorage).filter(k => k.startsWith('coffee_erp_'));
            
            if (keys.length === 0) {
                alert("No data found to export.");
                return;
            }

            keys.forEach(key => {
                try {
                    backupData[key] = JSON.parse(localStorage.getItem(key)!);
                } catch (e) {
                    console.warn(`Could not parse ${key} from localStorage during export.`);
                    backupData[key] = localStorage.getItem(key);
                }
            });

            const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `coffee-erp-backup-${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        } catch (error) {
            console.error("Failed to export data:", error);
            alert("An error occurred while exporting data. Check the console for details.");
        }
    };

    const handleImportClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        if (!window.confirm('Are you sure you want to import data? This will overwrite all current local data and reload the application.')) {
            if(fileInputRef.current) fileInputRef.current.value = "";
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const text = e.target?.result;
                if (typeof text !== 'string') throw new Error('Invalid file content.');
                
                const data = JSON.parse(text);
                
                Object.keys(localStorage)
                    .filter(k => k.startsWith('coffee_erp_'))
                    .forEach(key => localStorage.removeItem(key));

                Object.keys(data).forEach(key => {
                    if (key.startsWith('coffee_erp_')) {
                        localStorage.setItem(key, JSON.stringify(data[key]));
                    }
                });

                alert('Data imported successfully! The application will now reload.');
                window.location.reload();
            } catch (error) {
                alert('Failed to import data. Please ensure the file is a valid JSON backup.');
                console.error("Import error:", error);
            } finally {
                 if(fileInputRef.current) fileInputRef.current.value = "";
            }
        };
        reader.readAsText(file);
    };

    return (
        <div className="space-y-8 max-w-4xl mx-auto">
            <h1 className="text-3xl font-bold text-brand-brown-900">Settings & Data Management</h1>

            <div className="bg-white p-6 rounded-xl shadow-lg">
                <h2 className="text-xl font-semibold text-brand-brown-800 mb-4 border-b pb-2">Data Backup & Restore</h2>
                <p className="text-sm text-gray-600 mb-6">
                    Manage your application data here. You can export all your current data (stock, sales, orders, etc.) into a single JSON file as a backup. You can also restore the application state from a previously exported backup file.
                </p>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Export Card */}
                    <div className="bg-brand-brown-50 p-6 rounded-lg border border-brand-brown-200">
                        <div className="flex items-center mb-3">
                            <ExportIcon />
                            <h3 className="ml-2 text-lg font-semibold text-brand-brown-800">Export Data</h3>
                        </div>
                        <p className="text-sm text-gray-700 mb-4">
                            Download a JSON file containing all your application data. Keep this file in a safe place.
                        </p>
                        <button
                            onClick={handleExportData}
                            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-brand-brown-700 text-white font-semibold rounded-lg shadow-md hover:bg-brand-brown-800 transition-colors"
                        >
                            <ExportIcon />
                            Export All Data
                        </button>
                    </div>

                    {/* Import Card */}
                    <div className="bg-red-50 p-6 rounded-lg border border-red-200">
                         <div className="flex items-center mb-3">
                            <ImportIcon />
                            <h3 className="ml-2 text-lg font-semibold text-red-800">Import Data</h3>
                        </div>
                        <p className="text-sm text-red-700 mb-4">
                            <span className="font-bold">Warning:</span> This will overwrite all existing local data. Use this to restore from a backup file.
                        </p>
                        <button
                            onClick={handleImportClick}
                            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-red-600 text-white font-semibold rounded-lg shadow-md hover:bg-red-700 transition-colors"
                        >
                            <ImportIcon />
                            Import from File
                        </button>
                        <input
                            type="file"
                            ref={fileInputRef}
                            onChange={handleFileChange}
                            accept="application/json"
                            className="hidden"
                        />
                    </div>
                </div>
            </div>

             <div className="bg-white p-6 rounded-xl shadow-lg">
                <h2 className="text-xl font-semibold text-brand-brown-800 mb-4 border-b pb-2">Next Steps: Online & Real-time Collaboration</h2>
                <p className="text-sm text-gray-600">
                    This backup system is the first step in managing your data. The next major step is to move this application online, allowing you and your team to access and manage the business from any device, anywhere.
                </p>
                 <p className="text-sm text-gray-600 mt-2">
                   This involves setting up a centralized cloud database and a backend server. Once that's ready, we will update the application to connect to it, replacing the current local browser storage.
                </p>
                 <p className="text-sm text-brand-brown-700 font-semibold mt-4">
                    When you are ready, we can begin refactoring the data handling logic to prepare for this transition.
                </p>
            </div>
        </div>
    );
};

export default Settings;
