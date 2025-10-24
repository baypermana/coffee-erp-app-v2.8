import React, { useState, useMemo } from 'react';
import { useMockData } from '../hooks/useMockData';
import { User, UserRole } from '../types';

interface UserManagementProps {
    data: ReturnType<typeof useMockData>;
    currentUser: User | null;
}

const getRoleColor = (role: UserRole) => {
    switch (role) {
        case UserRole.ADMIN: return 'bg-red-200 text-red-800';
        case UserRole.ROASTER: return 'bg-yellow-200 text-yellow-800';
        case UserRole.QC: return 'bg-blue-200 text-blue-800';
        case UserRole.SALES: return 'bg-green-200 text-green-800';
        default: return 'bg-gray-200 text-gray-800';
    }
};

const UserManagement: React.FC<UserManagementProps> = ({ data, currentUser }) => {
    const { users } = data;
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<User | null>(null);

    const userList = useMemo(() => users.getAll(), [users.getAll]);

    if (currentUser?.role !== UserRole.ADMIN) {
        return (
             <div className="p-8 bg-white rounded-lg shadow-md text-center">
                <h1 className="text-2xl font-bold text-red-600">Access Denied</h1>
                <p className="mt-4 text-gray-600">You must be an administrator to manage users.</p>
            </div>
        );
    }

    const handleEdit = (user: User) => {
        setEditingUser(user);
        setIsModalOpen(true);
    };

    const handleSave = async (userData: User) => {
        // Only allow updating the role for security reasons.
        await users.update(userData.id, { role: userData.role });
        setIsModalOpen(false);
        setEditingUser(null);
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <h1 className="text-3xl font-bold text-brand-brown-900">User Management</h1>
                <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg text-sm text-yellow-800">
                    <strong>Security Update:</strong> User creation and deletion should now be handled directly in your Supabase dashboard for maximum security. Here, you can only edit user roles.
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-brand-brown-200">
                        <thead className="bg-brand-brown-100">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-bold text-brand-brown-700 uppercase">Username</th>
                                <th className="px-6 py-3 text-left text-xs font-bold text-brand-brown-700 uppercase">Role</th>
                                <th className="px-6 py-3 text-right text-xs font-bold text-brand-brown-700 uppercase">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-brand-brown-200">
                            {userList.map((user) => (
                                <tr key={user.id} className="hover:bg-brand-brown-50">
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-brand-brown-900">{user.username}</td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getRoleColor(user.role)}`}>
                                            {user.role}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                        <button onClick={() => handleEdit(user)} className="text-brand-brown-600 hover:text-brand-brown-900 mr-4">Edit Role</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {isModalOpen && <UserFormModal user={editingUser} onSave={handleSave} onClose={() => setIsModalOpen(false)} />}
        </div>
    );
};

interface UserFormModalProps {
    user: User | null;
    onSave: (data: User) => void;
    onClose: () => void;
}

const UserFormModal: React.FC<UserFormModalProps> = ({ user, onSave, onClose }) => {
    const [role, setRole] = useState(user?.role || UserRole.USER);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (user) {
            onSave({ ...user, role });
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center p-4">
            <div className="bg-white rounded-lg shadow-2xl p-8 w-full max-w-lg">
                <h2 className="text-2xl font-bold text-brand-brown-900 mb-6">Edit User Role for {user?.username}</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                     <div>
                        <label className="block text-sm font-medium text-gray-700">Username</label>
                        <input type="text" value={user?.username || ''} className="mt-1 block w-full p-2 border bg-gray-100 border-gray-300 rounded-md" disabled />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Role</label>
                        <select value={role} onChange={(e) => setRole(e.target.value as UserRole)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md">
                            {Object.values(UserRole).map(r => <option key={r} value={r}>{r}</option>)}
                        </select>
                    </div>
                     <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-800">
                       Password and username changes must be done via Supabase for security.
                    </div>
                    <div className="flex justify-end gap-4 pt-4">
                        <button type="button" onClick={onClose} className="px-5 py-2 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300">Cancel</button>
                        <button type="submit" className="px-5 py-2 bg-brand-brown-700 text-white font-semibold rounded-lg shadow-md hover:bg-brand-brown-800">Save Role</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default UserManagement;