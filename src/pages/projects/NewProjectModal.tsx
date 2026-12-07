import { useState } from 'react';
import type { Project, HostingProvider, DatabaseProvider, DomainProvider, ProjectStatus } from '../../types';

interface NewProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (projectData: Omit<Project, 'id' | 'createdAt'>, editingId?: string) => void;
  editingProject?: Project | null;
}

export function NewProjectModal({
  isOpen,
  onClose,
  onSave,
  editingProject
}: NewProjectModalProps) {
  const [name, setName] = useState(editingProject?.name || '');
  const [description, setDescription] = useState(editingProject?.description || '');
  const [githubUrl, setGithubUrl] = useState(editingProject?.githubUrl || '');
  const [status, setStatus] = useState<ProjectStatus>(editingProject?.status || 'live');

  // Deployment fields
  const [hostingProvider, setHostingProvider] = useState<HostingProvider>(editingProject?.deployment?.hostingProvider || 'vercel');
  const [productionUrl, setProductionUrl] = useState(editingProject?.deployment?.productionUrl || '');
  const [hostingDashboardUrl, setHostingDashboardUrl] = useState(editingProject?.deployment?.hostingDashboardUrl || '');

  const [databaseProvider, setDatabaseProvider] = useState<DatabaseProvider>(editingProject?.deployment?.databaseProvider || 'supabase');
  const [databaseProjectRef, setDatabaseProjectRef] = useState(editingProject?.deployment?.databaseProjectRef || '');
  const databaseDashboardUrl = editingProject?.deployment?.databaseDashboardUrl || '';

  const [domainProvider, setDomainProvider] = useState<DomainProvider>(editingProject?.deployment?.domainProvider || 'squarespace');
  const [customDomain, setCustomDomain] = useState(editingProject?.deployment?.customDomain || '');
  const domainDashboardUrl = editingProject?.deployment?.domainDashboardUrl || '';

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    onSave(
      {
        name: name.trim(),
        description: description.trim() || undefined,
        githubUrl: githubUrl.trim() || undefined,
        status,
        deployment: {
          hostingProvider,
          productionUrl: productionUrl.trim() || undefined,
          hostingDashboardUrl: hostingDashboardUrl.trim() || undefined,

          databaseProvider,
          databaseProjectRef: databaseProjectRef.trim() || undefined,
          databaseDashboardUrl: databaseDashboardUrl.trim() || undefined,

          domainProvider,
          customDomain: customDomain.trim() || undefined,
          domainDashboardUrl: domainDashboardUrl.trim() || undefined
        }
      },
      editingProject ? editingProject.id : undefined
    );

    onClose();
  };

  return (
    <div className="modal-overlay animate-[fadeIn_0.15s_ease-out]">
      <form 
        onSubmit={handleSubmit} 
        className="modal-content glass max-w-xl w-full mx-4 p-6 rounded-2xl border border-[var(--border-color)] max-h-[90vh] overflow-y-auto"
      >
        <div className="modal-header flex justify-between items-center mb-5 pb-3 border-b border-[var(--border-color)]">
          <div className="flex items-center gap-2">
            <span className="text-xl">{editingProject ? '✏️' : '🚀'}</span>
            <h3 className="modal-title text-lg font-bold">
              {editingProject ? 'Edit Project & Deployment Stack' : 'Add New Dev Project'}
            </h3>
          </div>
          <button 
            type="button" 
            onClick={onClose} 
            className="btn-icon-only text-sm cursor-pointer"
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        <div className="flex flex-col gap-5">
          {/* Section 1: Basic Info */}
          <div className="flex flex-col gap-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
              1. General Details
            </span>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-2 flex flex-col gap-1.5">
                <label className="text-xs uppercase tracking-wider font-bold">
                  Project Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Amaze Hub"
                  className="form-input text-sm w-full py-2 px-3 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--border-color)] text-[var(--text-main)] outline-none focus:border-[var(--color-primary)]"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  autoFocus
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase tracking-wider font-bold">
                  Status
                </label>
                <select
                  className="form-input text-sm w-full py-2 px-3 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--border-color)] text-[var(--text-main)] outline-none focus:border-[var(--color-primary)]"
                  value={status}
                  onChange={e => setStatus(e.target.value as ProjectStatus)}
                >
                  <option value="live">🟢 Live</option>
                  <option value="building">🟡 Building</option>
                  <option value="planning">🔵 Planning</option>
                  <option value="paused">⚪ Paused</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase tracking-wider font-bold">
                Description <span className="text-[var(--text-muted)] font-normal text-[10px]">(Optional)</span>
              </label>
              <textarea
                placeholder="Brief summary of purpose, tech stack, and goals..."
                rows={2}
                className="form-input text-sm w-full py-2 px-3 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--border-color)] text-[var(--text-main)] outline-none focus:border-[var(--color-primary)] resize-none"
                value={description}
                onChange={e => setDescription(e.target.value)}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase tracking-wider font-bold">
                GitHub Repository URL
              </label>
              <input
                type="url"
                placeholder="https://github.com/username/repository"
                className="form-input text-sm w-full py-2 px-3 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--border-color)] text-[var(--text-main)] outline-none focus:border-[var(--color-primary)] font-mono text-xs"
                value={githubUrl}
                onChange={e => setGithubUrl(e.target.value)}
              />
            </div>
          </div>

          {/* Section 2: Hosting & CI/CD */}
          <div className="flex flex-col gap-3 pt-3 border-t border-[var(--border-color)]">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
              2. Hosting & CI/CD
            </span>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase tracking-wider font-bold">Provider</label>
                <select
                  className="form-input text-sm w-full py-2 px-3 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--border-color)] text-[var(--text-main)] outline-none focus:border-[var(--color-primary)]"
                  value={hostingProvider}
                  onChange={e => setHostingProvider(e.target.value as HostingProvider)}
                >
                  <option value="vercel">▲ Vercel</option>
                  <option value="netlify">💎 Netlify</option>
                  <option value="cloudflare">🟠 Cloudflare Pages</option>
                  <option value="railway">🚂 Railway</option>
                  <option value="other">🌐 Other / Self-hosted</option>
                  <option value="none">💻 None / Local only</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase tracking-wider font-bold">Live Production URL</label>
                <input
                  type="text"
                  placeholder="https://myproject.vercel.app"
                  className="form-input text-sm w-full py-2 px-3 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--border-color)] text-[var(--text-main)] outline-none focus:border-[var(--color-primary)] font-mono text-xs"
                  value={productionUrl}
                  onChange={e => setProductionUrl(e.target.value)}
                />
              </div>
            </div>

            {hostingProvider !== 'none' && (
              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase tracking-wider font-bold text-[var(--text-muted)]">
                  Hosting Dashboard URL <span className="font-normal text-[10px]">(Optional override)</span>
                </label>
                <input
                  type="url"
                  placeholder="https://vercel.com/my-team/my-project"
                  className="form-input text-sm w-full py-2 px-3 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--border-color)] text-[var(--text-main)] outline-none focus:border-[var(--color-primary)] font-mono text-xs"
                  value={hostingDashboardUrl}
                  onChange={e => setHostingDashboardUrl(e.target.value)}
                />
              </div>
            )}
          </div>

          {/* Section 3: Database & Backend */}
          <div className="flex flex-col gap-3 pt-3 border-t border-[var(--border-color)]">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
              3. Database & Backend
            </span>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase tracking-wider font-bold">Provider</label>
                <select
                  className="form-input text-sm w-full py-2 px-3 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--border-color)] text-[var(--text-main)] outline-none focus:border-[var(--color-primary)]"
                  value={databaseProvider}
                  onChange={e => setDatabaseProvider(e.target.value as DatabaseProvider)}
                >
                  <option value="supabase">⚡ Supabase</option>
                  <option value="firebase">🔥 Firebase</option>
                  <option value="railway">🚂 Railway DB</option>
                  <option value="postgres">🐘 PostgreSQL</option>
                  <option value="other">🗄️ Other DB</option>
                  <option value="none">⚪ None</option>
                </select>
              </div>

              {databaseProvider !== 'none' && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs uppercase tracking-wider font-bold">Project Ref ID</label>
                  <input
                    type="text"
                    placeholder="e.g. vvytvhgymbgyddxrrtgd"
                    className="form-input text-sm w-full py-2 px-3 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--border-color)] text-[var(--text-main)] outline-none focus:border-[var(--color-primary)] font-mono text-xs"
                    value={databaseProjectRef}
                    onChange={e => setDatabaseProjectRef(e.target.value)}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Section 4: Domain & DNS */}
          <div className="flex flex-col gap-3 pt-3 border-t border-[var(--border-color)]">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
              4. Custom Domain & DNS
            </span>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase tracking-wider font-bold">Provider</label>
                <select
                  className="form-input text-sm w-full py-2 px-3 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--border-color)] text-[var(--text-main)] outline-none focus:border-[var(--color-primary)]"
                  value={domainProvider}
                  onChange={e => setDomainProvider(e.target.value as DomainProvider)}
                >
                  <option value="squarespace">🌐 Squarespace</option>
                  <option value="cloudflare">🟠 Cloudflare DNS</option>
                  <option value="namecheap">🏷️ Namecheap</option>
                  <option value="godaddy">🌐 GoDaddy</option>
                  <option value="other">🌐 Other DNS</option>
                  <option value="none">🔗 None / Subdomain</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase tracking-wider font-bold">Custom Domain</label>
                <input
                  type="text"
                  placeholder="e.g. myproject.com"
                  className="form-input text-sm w-full py-2 px-3 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--border-color)] text-[var(--text-main)] outline-none focus:border-[var(--color-primary)] font-mono text-xs"
                  value={customDomain}
                  onChange={e => setCustomDomain(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-[var(--border-color)]">
          <button
            type="button"
            onClick={onClose}
            className="btn btn-secondary py-2 px-4 rounded-xl text-xs font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn btn-primary py-2 px-5 rounded-xl text-xs font-bold cursor-pointer"
          >
            {editingProject ? 'Save Changes' : 'Create Project'}
          </button>
        </div>
      </form>
    </div>
  );
}
