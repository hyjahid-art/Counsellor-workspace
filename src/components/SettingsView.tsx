import React, { useState } from 'react';
import { Lock, Plus, RotateCcw } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { RoleKey, RolePermissions } from '../types/crm';
import { formatDateTime } from '../utils/crmRules';

type SettingsTab = 'organization' | 'roles' | 'users' | 'audit';

const PERMISSION_LABELS: { key: keyof RolePermissions; label: string }[] = [
  { key: 'canViewFinancials', label: 'View & Edit Financial Records' },
  { key: 'canManageStudents', label: 'Register & Edit Students' },
  { key: 'canCreateApplications', label: 'Create & Manage Applications' },
  { key: 'canReviewDocuments', label: 'Approve / Reject Documents' },
  { key: 'canManageTemplates', label: 'Configure Document Templates' },
  { key: 'canManageSettings', label: 'Manage Organization & Roles' },
  { key: 'canUseAI', label: 'Use AI Assistant' },
];

export function SettingsView() {
  const {
    state,
    permissions,
    currentRole,
    updateOrganization,
    updateRolePermissions,
    saveUserAccount,
    resetDemoData,
  } = useWorkspace();

  const [activeTab, setActiveTab] = useState<SettingsTab>('organization');
  const [orgName, setOrgName] = useState(state.organization.name);
  const [orgTagline, setOrgTagline] = useState(state.organization.tagline);
  const [orgCountry, setOrgCountry] = useState(state.organization.country);
  const [orgCurrency, setOrgCurrency] = useState(state.organization.defaultCurrency);
  const [newCategory, setNewCategory] = useState('');
  const [savedToast, setSavedToast] = useState(false);

  // New user form
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userTitle, setUserTitle] = useState('');
  const [userRole, setUserRole] = useState<RoleKey>('counsellor');

  if (!permissions.canManageSettings) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-12 text-center max-w-2xl mx-auto">
        <Lock className="w-10 h-10 text-slate-300 mx-auto mb-3" />
        <h1 className="font-display text-lg font-semibold text-slate-900">
          Settings Access Restricted
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Your current role ({currentRole.name}) does not have permission to modify organization settings or role permissions. Switch to Super Admin or Administrator in the sidebar to configure workspace rules.
        </p>
      </div>
    );
  }

  const handleSaveOrg = (e: React.FormEvent) => {
    e.preventDefault();
    updateOrganization({
      name: orgName.trim() || state.organization.name,
      tagline: orgTagline.trim(),
      country: orgCountry.trim(),
      defaultCurrency: orgCurrency.trim().toUpperCase() || 'USD',
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  };

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userName.trim() || !userEmail.trim()) return;
    saveUserAccount({
      name: userName.trim(),
      email: userEmail.trim(),
      title: userTitle.trim() || 'Education Counsellor',
      role: userRole,
      active: true,
    });
    setUserName('');
    setUserEmail('');
    setUserTitle('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Organization & Access Settings
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Configure consultancy profile, role-based permissions, team accounts, and audit logs.
          </p>
        </div>

        <button
          type="button"
          onClick={resetDemoData}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 self-start sm:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Demo Data</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto w-fit max-w-full">
        {(
          [
            { key: 'organization', label: 'Organization Details' },
            { key: 'roles', label: 'Roles & Permissions' },
            { key: 'users', label: `Team Users (${state.users.length})` },
            { key: 'audit', label: `Audit Logs (${state.activityLogs.length})` },
          ] as { key: SettingsTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === tab.key
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'organization' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={handleSaveOrg}
            className="bg-white border border-slate-200 rounded-lg p-5 space-y-4"
          >
            <h2 className="font-display text-base font-semibold text-slate-900">
              Consultancy Profile
            </h2>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Organization Name
              </label>
              <input
                type="text"
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Tagline</label>
              <input
                type="text"
                value={orgTagline}
                onChange={(e) => setOrgTagline(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Headquarters Country
                </label>
                <input
                  type="text"
                  value={orgCountry}
                  onChange={(e) => setOrgCountry(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Default Currency
                </label>
                <input
                  type="text"
                  value={orgCurrency}
                  onChange={(e) => setOrgCurrency(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-md"
                />
              </div>
            </div>
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-emerald-700 font-medium">
                {savedToast ? 'Organization details saved.' : ''}
              </span>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800"
              >
                Save Organization
              </button>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Document Categories
            </h2>
            <div className="flex gap-2">
              <input
                type="text"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="Add new document category..."
                className="flex-1 px-3 py-1.5 text-sm border border-slate-200 rounded-md"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newCategory.trim()) return;
                  if (!state.organization.documentCategories.includes(newCategory.trim())) {
                    updateOrganization({
                      documentCategories: [
                        ...state.organization.documentCategories,
                        newCategory.trim(),
                      ],
                    });
                  }
                  setNewCategory('');
                }}
                className="px-3 py-1.5 text-xs font-medium bg-slate-100 text-slate-800 rounded-md hover:bg-slate-200"
              >
                Add
              </button>
            </div>
            <ul className="divide-y divide-slate-100 border border-slate-200 rounded-md text-xs">
              {state.organization.documentCategories.map((cat) => (
                <li key={cat} className="px-3 py-2 flex items-center justify-between">
                  <span className="font-medium text-slate-800">{cat}</span>
                  {cat !== 'Financial' && (
                    <button
                      type="button"
                      onClick={() =>
                        updateOrganization({
                          documentCategories: state.organization.documentCategories.filter(
                            (c) => c !== cat
                          ),
                        })
                      }
                      className="text-red-700 hover:underline"
                    >
                      Remove
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {activeTab === 'roles' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Role-Based Permission Matrix
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Changes apply immediately across financial records, document review, templates, and AI Assistant access.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
                  <th className="py-3 px-4">Permission</th>
                  {state.roles.map((r) => (
                    <th key={r.key} className="py-3 px-4 text-center">
                      {r.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {PERMISSION_LABELS.map((perm) => (
                  <tr key={perm.key} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-medium text-slate-900">{perm.label}</td>
                    {state.roles.map((role) => {
                      const checked = role.permissions[perm.key];
                      const locked = role.key === 'super_admin' && perm.key === 'canManageSettings';
                      return (
                        <td key={role.key} className="py-3 px-4 text-center">
                          <input
                            type="checkbox"
                            disabled={locked}
                            checked={checked}
                            aria-label={`${perm.label} for ${role.name}`}
                            onChange={(e) =>
                              updateRolePermissions(role.key, {
                                [perm.key]: e.target.checked,
                              })
                            }
                            className="w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600 disabled:opacity-50"
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleAddUser}
            className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5 space-y-4 h-fit"
          >
            <div className="flex items-center gap-2">
              <Plus className="w-4 h-4 text-blue-700" />
              <h2 className="font-display text-base font-semibold text-slate-900">
                Add Team Member
              </h2>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={userEmail}
                onChange={(e) => setUserEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Title</label>
              <input
                type="text"
                value={userTitle}
                onChange={(e) => setUserTitle(e.target.value)}
                placeholder="e.g. Australia Counsellor"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Role</label>
              <select
                value={userRole}
                onChange={(e) => setUserRole(e.target.value as RoleKey)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-md"
              >
                {state.roles.map((r) => (
                  <option key={r.key} value={r.key}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="w-full px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800"
            >
              Add User
            </button>
          </form>

          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Consultancy Team Accounts
              </h2>
            </div>
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-4">Member</th>
                  <th className="py-2.5 px-4">Title</th>
                  <th className="py-2.5 px-4">Assigned Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{u.name}</div>
                      <div className="text-xs text-slate-500">{u.email}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">{u.title}</td>
                    <td className="py-3 px-4">
                      <select
                        value={u.role}
                        onChange={(e) =>
                          saveUserAccount({
                            ...u,
                            role: e.target.value as RoleKey,
                          })
                        }
                        aria-label={`Role for ${u.name}`}
                        className="px-2.5 py-1 text-xs bg-white border border-slate-200 rounded"
                      >
                        {state.roles.map((r) => (
                          <option key={r.key} value={r.key}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'audit' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Global Activity & Audit Trail
            </h2>
          </div>
          <ul className="divide-y divide-slate-100">
            {state.activityLogs.map((log) => (
              <li key={log.id} className="px-5 py-3 flex items-start justify-between gap-4 text-xs">
                <div>
                  <span className="font-semibold text-slate-900">{log.action}</span>
                  <span className="mx-2 text-slate-300">·</span>
                  <span className="text-slate-600">{log.details}</span>
                  <div className="text-slate-400 mt-0.5">
                    {log.actorName} · {log.entityType} ({log.entityId})
                  </div>
                </div>
                <span className="font-mono text-slate-400 whitespace-nowrap">
                  {formatDateTime(log.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
