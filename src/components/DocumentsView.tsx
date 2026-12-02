import React, { useMemo, useState } from 'react';
import {
  FileCheck2,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  DocumentRequiredStatus,
  DocumentTemplate,
  DocumentTemplateItem,
  StudentDocument,
} from '../types/crm';
import {
  formatShortDate,
  isDocumentExpired,
} from '../utils/crmRules';
import { getDocumentStatusTone, StatusText } from './StatusText';
import { ReviewDocumentModal, UploadDocumentModal } from './DocumentActionModals';

interface DocumentsViewProps {
  onOpenStudent: (studentId: string) => void;
}

type DocModuleTab = 'queue' | 'templates';

export function DocumentsView({ onOpenStudent }: DocumentsViewProps) {
  const { state, permissions, saveTemplate, deleteTemplate } = useWorkspace();
  const [activeTab, setActiveTab] = useState<DocModuleTab>('queue');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [uploadTarget, setUploadTarget] = useState<{
    studentId: string;
    doc?: StudentDocument;
  } | null>(null);
  const [reviewDoc, setReviewDoc] = useState<StudentDocument | null>(null);

  // Template editor state
  const [editingTemplate, setEditingTemplate] = useState<
    (Omit<DocumentTemplate, 'id' | 'updatedAt'> & { id?: string }) | null
  >(null);
  const [newItemType, setNewItemType] = useState('');
  const [newItemCategory, setNewItemCategory] = useState('Academic');
  const [newItemRequired, setNewItemRequired] = useState<DocumentRequiredStatus>('Required');

  const visibleDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.documents.filter((doc) => {
      if (!permissions.canViewFinancials && doc.isConfidentialFinancial) {
        return false;
      }
      const expired = isDocumentExpired(doc);
      if (statusFilter === 'needs_review' && doc.status !== 'Received') return false;
      if (
        statusFilter === 'missing' &&
        !(doc.requiredStatus === 'Required' && (doc.status === 'Missing' || doc.status === 'Rejected'))
      ) {
        return false;
      }
      if (statusFilter === 'expired' && !expired) return false;
      if (statusFilter === 'approved' && doc.status !== 'Approved') return false;

      if (!q) return true;
      const stu = state.students.find((s) => s.id === doc.studentId);
      return (
        doc.documentType.toLowerCase().includes(q) ||
        doc.category.toLowerCase().includes(q) ||
        (doc.fileName?.toLowerCase().includes(q) ?? false) ||
        (stu?.fullName.toLowerCase().includes(q) ?? false) ||
        doc.studentId.toLowerCase().includes(q)
      );
    });
  }, [state.documents, state.students, permissions.canViewFinancials, statusFilter, searchQuery]);

  const startNewTemplate = () => {
    setEditingTemplate({
      name: '',
      country: state.organization.targetDestinations[0] || 'United Kingdom',
      studyLevel: 'Postgraduate',
      applicationType: 'Direct University Application',
      university: 'Any',
      items: [],
    });
  };

  const addTemplateItem = () => {
    if (!editingTemplate || !newItemType.trim()) return;
    const item: DocumentTemplateItem = {
      id: `ti-${Date.now()}`,
      documentType: newItemType.trim(),
      category: newItemCategory,
      requiredStatus: newItemRequired,
    };
    setEditingTemplate({
      ...editingTemplate,
      items: [...editingTemplate.items, item],
    });
    setNewItemType('');
  };

  const handleSaveTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTemplate || !editingTemplate.name.trim()) return;
    saveTemplate(editingTemplate);
    setEditingTemplate(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Document Management & Templates
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Verify student submissions, monitor expiries, and configure reusable document requirement templates.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('queue')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'queue'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Document Verification Queue
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('templates')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'templates'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Requirement Templates ({state.templates.length})
          </button>
        </div>
      </div>

      {activeTab === 'queue' && (
        <div className="space-y-4">
          {/* Controls */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
              {[
                { key: 'all', label: 'All Documents' },
                { key: 'needs_review', label: 'Needs Review (Received)' },
                { key: 'missing', label: 'Missing / Rejected Required' },
                { key: 'expired', label: 'Expired' },
                { key: 'approved', label: 'Approved' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    statusFilter === tab.key
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search student or document..."
                  aria-label="Search documents"
                  className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-200 rounded-md"
                />
              </div>
              {state.students.length > 0 && (
                <button
                  type="button"
                  onClick={() => setUploadTarget({ studentId: state.students[0].id })}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload</span>
                </button>
              )}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            {visibleDocs.length === 0 ? (
              <div className="p-12 text-center">
                <FileCheck2 className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                <p className="text-sm text-slate-600">No documents match the selected filter.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                      <th className="py-3 px-4">Student</th>
                      <th className="py-3 px-4">Document Type</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">File</th>
                      <th className="py-3 px-4">Expiry</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {visibleDocs.map((doc) => {
                      const stu = state.students.find((s) => s.id === doc.studentId);
                      const expired = isDocumentExpired(doc);
                      return (
                        <tr key={doc.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4">
                            <button
                              type="button"
                              onClick={() => onOpenStudent(doc.studentId)}
                              className="font-medium text-blue-700 hover:underline text-left"
                            >
                              {stu?.fullName || doc.studentId}
                            </button>
                            <div className="text-xs font-mono text-slate-400">{doc.studentId}</div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-medium text-slate-900">{doc.documentType}</div>
                            <div className="text-xs text-slate-400">{doc.requiredStatus}</div>
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-600">{doc.category}</td>
                          <td className="py-3 px-4 text-xs">
                            {doc.fileName ? (
                              <div>
                                <span className="text-slate-800">{doc.fileName}</span>
                                <div className="text-[11px] text-slate-400 font-mono">
                                  v{Math.max(1, doc.versionHistory.length)} ·{' '}
                                  {formatShortDate(doc.uploadDate)}
                                </div>
                              </div>
                            ) : (
                              <span className="text-slate-400">Not uploaded</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-xs font-mono">
                            {doc.expiryDate ? (
                              <span className={expired ? 'text-red-700 font-semibold' : 'text-slate-600'}>
                                {formatShortDate(doc.expiryDate)}
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <StatusText
                              label={expired ? 'Expired' : doc.status}
                              tone={getDocumentStatusTone(doc.status, expired)}
                              showIcon
                            />
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                            <button
                              type="button"
                              onClick={() =>
                                setUploadTarget({ studentId: doc.studentId, doc })
                              }
                              className="text-xs font-medium text-blue-700 hover:underline"
                            >
                              {doc.fileName ? 'Re-upload' : 'Upload'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setReviewDoc(doc)}
                              className="text-xs font-medium text-slate-700 hover:underline"
                            >
                              {permissions.canReviewDocuments && doc.fileName
                                ? 'Review'
                                : 'History'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'templates' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-slate-600">
              Templates define reusable checklists by country, study level, and university. Edits apply to future applications without modifying existing application snapshots.
            </p>
            {permissions.canManageTemplates && (
              <button
                type="button"
                onClick={startNewTemplate}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Template</span>
              </button>
            )}
          </div>

          {editingTemplate && (
            <form
              onSubmit={handleSaveTemplate}
              className="bg-white border border-blue-200 rounded-lg p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-slate-900">
                  {editingTemplate.id ? 'Edit Template' : 'Create Document Template'}
                </h2>
                <button
                  type="button"
                  onClick={() => setEditingTemplate(null)}
                  className="text-xs text-slate-500 hover:text-slate-900"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Template Name
                  </label>
                  <input
                    type="text"
                    value={editingTemplate.name}
                    onChange={(e) =>
                      setEditingTemplate({ ...editingTemplate, name: e.target.value })
                    }
                    placeholder="e.g. UK Undergraduate UCAS Pack"
                    className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Country</label>
                  <select
                    value={editingTemplate.country}
                    onChange={(e) =>
                      setEditingTemplate({ ...editingTemplate, country: e.target.value })
                    }
                    className="w-full px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-md"
                  >
                    {state.organization.targetDestinations.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Study Level
                  </label>
                  <select
                    value={editingTemplate.studyLevel}
                    onChange={(e) =>
                      setEditingTemplate({ ...editingTemplate, studyLevel: e.target.value })
                    }
                    className="w-full px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-md"
                  >
                    <option value="Foundation">Foundation</option>
                    <option value="Undergraduate">Undergraduate</option>
                    <option value="Postgraduate">Postgraduate</option>
                    <option value="PhD / Research">PhD / Research</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-700">
                  Template Items ({editingTemplate.items.length})
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={newItemType}
                    onChange={(e) => setNewItemType(e.target.value)}
                    placeholder="Document type name..."
                    className="flex-1 px-3 py-1.5 text-xs border border-slate-200 rounded-md"
                  />
                  <select
                    value={newItemCategory}
                    onChange={(e) => setNewItemCategory(e.target.value)}
                    className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md"
                  >
                    {state.organization.documentCategories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newItemRequired}
                    onChange={(e) =>
                      setNewItemRequired(e.target.value as DocumentRequiredStatus)
                    }
                    className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md"
                  >
                    <option value="Required">Required</option>
                    <option value="Optional">Optional</option>
                  </select>
                  <button
                    type="button"
                    onClick={addTemplateItem}
                    className="px-3 py-1.5 text-xs font-medium bg-slate-100 text-slate-800 rounded-md hover:bg-slate-200"
                  >
                    Add Item
                  </button>
                </div>

                {editingTemplate.items.length > 0 && (
                  <ul className="divide-y divide-slate-100 border border-slate-200 rounded-md text-xs">
                    {editingTemplate.items.map((item) => (
                      <li key={item.id} className="px-3 py-2 flex items-center justify-between">
                        <span>
                          <span className="font-medium text-slate-900">{item.documentType}</span>
                          <span className="mx-2 text-slate-300">·</span>
                          <span className="text-slate-500">{item.category}</span>
                          <span className="mx-2 text-slate-300">·</span>
                          <span>{item.requiredStatus}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setEditingTemplate({
                              ...editingTemplate,
                              items: editingTemplate.items.filter((i) => i.id !== item.id),
                            })
                          }
                          className="text-red-700 hover:underline"
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800"
                >
                  Save Template
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.templates.map((tpl) => (
              <div key={tpl.id} className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-900">
                      {tpl.name}
                    </h3>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {tpl.country} · {tpl.studyLevel} · {tpl.university}
                    </div>
                  </div>
                  {permissions.canManageTemplates && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingTemplate(tpl)}
                        className="text-xs font-medium text-blue-700 hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTemplate(tpl.id)}
                        className="text-slate-400 hover:text-red-700"
                        aria-label={`Delete ${tpl.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <ul className="divide-y divide-slate-100 border-t border-slate-100 pt-2 text-xs">
                  {tpl.items.map((item) => (
                    <li key={item.id} className="py-1.5 flex items-center justify-between gap-2">
                      <span className="text-slate-800">{item.documentType}</span>
                      <span className="text-slate-500 whitespace-nowrap">
                        {item.category} · {item.requiredStatus}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      {uploadTarget && (
        <UploadDocumentModal
          studentId={uploadTarget.studentId}
          existingDoc={uploadTarget.doc}
          onClose={() => setUploadTarget(null)}
        />
      )}
      {reviewDoc && (
        <ReviewDocumentModal doc={reviewDoc} onClose={() => setReviewDoc(null)} />
      )}
    </div>
  );
}
