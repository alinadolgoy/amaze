import type { Project, HostingProvider, DatabaseProvider, DomainProvider } from '../../types';

interface ProjectDetailViewProps {
  project: Project | null;
  onEdit: (project: Project) => void;
  onDelete: (projectId: string) => void;
  onOpenNewModal: () => void;
}

const getHostingMeta = (provider?: HostingProvider) => {
  switch (provider) {
    case 'vercel':
      return { name: 'Vercel', icon: '▲', color: '#ffffff', defaultDash: 'https://vercel.com/dashboard' };
    case 'netlify':
      return { name: 'Netlify', icon: '💎', color: '#00c7b7', defaultDash: 'https://app.netlify.com' };
    case 'cloudflare':
      return { name: 'Cloudflare Pages', icon: '🟠', color: '#f38020', defaultDash: 'https://dash.cloudflare.com' };
    case 'railway':
      return { name: 'Railway', icon: '🚂', color: '#a855f7', defaultDash: 'https://railway.app' };
    case 'other':
      return { name: 'Custom Host', icon: '🌐', color: '#6366f1', defaultDash: '' };
    default:
      return { name: 'None / Local', icon: '💻', color: 'var(--text-muted)', defaultDash: '' };
  }
};

const getDatabaseMeta = (provider?: DatabaseProvider) => {
  switch (provider) {
    case 'supabase':
      return { name: 'Supabase', icon: '⚡', color: '#3ecf8e', defaultDash: 'https://supabase.com/dashboard' };
    case 'firebase':
      return { name: 'Firebase', icon: '🔥', color: '#ffca28', defaultDash: 'https://console.firebase.google.com' };
    case 'postgres':
      return { name: 'PostgreSQL', icon: '🐘', color: '#336791', defaultDash: '' };
    case 'railway':
      return { name: 'Railway DB', icon: '🚂', color: '#a855f7', defaultDash: 'https://railway.app' };
    case 'other':
      return { name: 'Custom DB', icon: '🗄️', color: '#6366f1', defaultDash: '' };
    default:
      return { name: 'None', icon: '⚪', color: 'var(--text-muted)', defaultDash: '' };
  }
};

const getDomainMeta = (provider?: DomainProvider) => {
  switch (provider) {
    case 'squarespace':
      return { name: 'Squarespace', icon: '🌐', color: '#ffffff', defaultDash: 'https://account.squarespace.com/domains' };
    case 'cloudflare':
      return { name: 'Cloudflare DNS', icon: '🟠', color: '#f38020', defaultDash: 'https://dash.cloudflare.com' };
    case 'namecheap':
      return { name: 'Namecheap', icon: '🏷️', color: '#de3723', defaultDash: 'https://ap.www.namecheap.com' };
    case 'godaddy':
      return { name: 'GoDaddy', icon: '🌐', color: '#1bdbdb', defaultDash: 'https://dcc.godaddy.com' };
    case 'other':
      return { name: 'Custom DNS', icon: '🌐', color: '#6366f1', defaultDash: '' };
    default:
      return { name: 'Default Subdomain', icon: '🔗', color: 'var(--text-muted)', defaultDash: '' };
  }
};

const getStatusBadge = (status?: string) => {
  switch (status) {
    case 'live':
      return { label: 'Live', badgeClass: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20', dotClass: 'bg-emerald-500' };
    case 'building':
      return { label: 'Building', badgeClass: 'text-amber-500 bg-amber-500/10 border-amber-500/20', dotClass: 'bg-amber-500' };
    case 'planning':
      return { label: 'Planning', badgeClass: 'text-blue-500 bg-blue-500/10 border-blue-500/20', dotClass: 'bg-blue-500' };
    case 'paused':
      return { label: 'Paused', badgeClass: 'text-zinc-400 bg-zinc-500/10 border-zinc-500/20', dotClass: 'bg-zinc-400' };
    default:
      return { label: 'Live', badgeClass: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20', dotClass: 'bg-emerald-500' };
  }
};

export function ProjectDetailView({
  project,
  onEdit,
  onDelete,
  onOpenNewModal
}: ProjectDetailViewProps) {
  if (!project) {
    return (
      <div className="w-full max-w-2xl mx-auto px-4 py-16 flex flex-col items-center justify-center text-center animate-[fadeIn_0.3s_ease-out]">
        <div className="w-20 h-20 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-center text-4xl mb-6 shadow-sm">
          📁
        </div>
        <h2 className="text-2xl font-extrabold tracking-tight mb-2">No Project Selected</h2>
        <p className="text-sm text-[var(--text-muted)] max-w-sm mb-6 leading-relaxed">
          Select a project from the left panel, or create a new personal dev project to track its deployment and stack.
        </p>
        <button
          onClick={onOpenNewModal}
          className="btn btn-primary py-2.5 px-6 rounded-xl text-sm font-bold flex items-center gap-2 cursor-pointer shadow-md"
        >
          <span>➕</span>
          <span>Add New Project</span>
        </button>
      </div>
    );
  }

  const hosting = getHostingMeta(project.deployment?.hostingProvider);
  const database = getDatabaseMeta(project.deployment?.databaseProvider);
  const domain = getDomainMeta(project.deployment?.domainProvider);
  const statusBadge = getStatusBadge(project.status);

  const formattedDate = new Date(project.createdAt).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-6 md:py-8 animate-[fadeIn_0.3s_ease-out] flex flex-col gap-6">
      {/* Top Header Card */}
      <header className="glass rounded-2xl p-6 border border-[var(--border-color)] shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 via-purple-600 to-pink-500 flex items-center justify-center text-white text-2xl font-bold shadow-md shrink-0">
            🚀
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-black tracking-tight">{project.name}</h1>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border flex items-center gap-1.5 ${statusBadge.badgeClass}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${statusBadge.dotClass} animate-pulse`} />
                {statusBadge.label}
              </span>
            </div>
            <span className="text-xs text-[var(--text-muted)] mt-0.5">Created on {formattedDate}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => onEdit(project)}
            className="btn btn-secondary py-1.5 px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer hover:bg-[var(--bg-tertiary)]"
            title="Edit Project"
          >
            <span>✏️</span>
            <span>Edit</span>
          </button>

          <button
            onClick={() => {
              if (window.confirm(`Are you sure you want to delete "${project.name}"?`)) {
                onDelete(project.id);
              }
            }}
            className="btn btn-secondary py-1.5 px-3.5 rounded-xl text-xs font-semibold text-red-500 hover:text-red-400 hover:bg-red-500/10 border border-red-500/20 cursor-pointer flex items-center gap-1.5 transition-colors"
            title="Delete Project"
          >
            <span>🗑️</span>
            <span>Delete</span>
          </button>
        </div>
      </header>

      {/* Description Box */}
      {project.description && (
        <div className="glass rounded-2xl p-5 border border-[var(--border-color)]">
          <span className="text-[10px] uppercase tracking-wider font-bold text-[var(--text-muted)] mb-1 block">
            About Project
          </span>
          <p className="text-sm leading-relaxed text-[var(--text-main)] whitespace-pre-wrap">
            {project.description}
          </p>
        </div>
      )}

      {/* Deployment & Infrastructure 4-Box Grid */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5">
            <span>🌐</span>
            <span>Deployment & Infrastructure Stack</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Box 1: Source Code (GitHub) */}
          <div className="glass rounded-2xl p-5 border border-[var(--border-color)] shadow-sm flex flex-col justify-between gap-4 relative overflow-hidden group hover:border-[var(--color-primary)]/40 transition-all">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xl">🐙</span>
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">Source Code</span>
                </div>
                <span className="text-xs font-semibold text-[var(--text-main)]">GitHub</span>
              </div>

              <div className="mt-1">
                {project.githubUrl ? (
                  <span className="text-xs text-[var(--text-muted)] font-mono truncate block" title={project.githubUrl}>
                    {project.githubUrl.replace(/^https?:\/\//, '')}
                  </span>
                ) : (
                  <span className="text-xs text-[var(--text-muted)] italic">No repository linked</span>
                )}
              </div>
            </div>

            {project.githubUrl ? (
              <a
                href={project.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[var(--bg-tertiary)] transition-all"
              >
                <span>Open GitHub Repo</span>
                <span className="text-[10px] opacity-70">↗</span>
              </a>
            ) : (
              <div className="py-2 px-3 text-center text-xs text-[var(--text-muted)] italic">
                Repo not linked
              </div>
            )}
          </div>

          {/* Box 2: Hosting & CI/CD */}
          <div className="glass rounded-2xl p-5 border border-[var(--border-color)] shadow-sm flex flex-col justify-between gap-4 relative overflow-hidden group hover:border-[var(--color-primary)]/40 transition-all">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xl">{hosting.icon}</span>
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">Hosting & CI/CD</span>
                </div>
                <span className="text-xs font-semibold text-[var(--text-main)]">{hosting.name}</span>
              </div>

              <div className="mt-1 flex flex-col gap-1">
                {project.deployment?.productionUrl ? (
                  <a
                    href={project.deployment.productionUrl.startsWith('http') ? project.deployment.productionUrl : `https://${project.deployment.productionUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-[var(--color-primary)] font-mono hover:underline truncate block"
                    title={project.deployment.productionUrl}
                  >
                    🔗 {project.deployment.productionUrl.replace(/^https?:\/\//, '')}
                  </a>
                ) : (
                  <span className="text-xs text-[var(--text-muted)] italic">No live URL specified</span>
                )}
              </div>
            </div>

            {project.deployment?.hostingDashboardUrl || (hosting.defaultDash && project.deployment?.hostingProvider !== 'none') ? (
              <a
                href={project.deployment?.hostingDashboardUrl || hosting.defaultDash}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[var(--bg-tertiary)] transition-all"
              >
                <span>{hosting.name} Dashboard</span>
                <span className="text-[10px] opacity-70">↗</span>
              </a>
            ) : (
              <div className="py-2 px-3 text-center text-xs text-[var(--text-muted)] italic">
                Local / unhosted
              </div>
            )}
          </div>

          {/* Box 3: Database & Backend */}
          <div className="glass rounded-2xl p-5 border border-[var(--border-color)] shadow-sm flex flex-col justify-between gap-4 relative overflow-hidden group hover:border-[var(--color-primary)]/40 transition-all">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xl">{database.icon}</span>
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">Database & Backend</span>
                </div>
                <span className="text-xs font-semibold text-[var(--text-main)]">{database.name}</span>
              </div>

              <div className="mt-1">
                {project.deployment?.databaseProjectRef ? (
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-[var(--text-muted)]">Ref ID:</span>
                    <span className="text-xs font-mono bg-[var(--bg-tertiary)] px-2 py-0.5 rounded border border-[var(--border-color)] text-[var(--text-main)]">
                      {project.deployment.databaseProjectRef}
                    </span>
                  </div>
                ) : (
                  <span className="text-xs text-[var(--text-muted)] italic">
                    {project.deployment?.databaseProvider === 'none' ? 'No database attached' : 'No ref specified'}
                  </span>
                )}
              </div>
            </div>

            {project.deployment?.databaseDashboardUrl || (database.defaultDash && project.deployment?.databaseProvider !== 'none') ? (
              <a
                href={project.deployment?.databaseDashboardUrl || (project.deployment?.databaseProjectRef && project.deployment?.databaseProvider === 'supabase' ? `https://supabase.com/dashboard/project/${project.deployment.databaseProjectRef}` : database.defaultDash)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[var(--bg-tertiary)] transition-all"
              >
                <span>{database.name} Console</span>
                <span className="text-[10px] opacity-70">↗</span>
              </a>
            ) : (
              <div className="py-2 px-3 text-center text-xs text-[var(--text-muted)] italic">
                No database
              </div>
            )}
          </div>

          {/* Box 4: Domain & DNS */}
          <div className="glass rounded-2xl p-5 border border-[var(--border-color)] shadow-sm flex flex-col justify-between gap-4 relative overflow-hidden group hover:border-[var(--color-primary)]/40 transition-all">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xl">{domain.icon}</span>
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">Domain & DNS</span>
                </div>
                <span className="text-xs font-semibold text-[var(--text-main)]">{domain.name}</span>
              </div>

              <div className="mt-1">
                {project.deployment?.customDomain ? (
                  <span className="text-xs font-mono font-semibold text-[var(--text-main)] flex items-center gap-1.5">
                    <span>🏷️</span>
                    <span>{project.deployment.customDomain.replace(/^https?:\/\//, '')}</span>
                  </span>
                ) : (
                  <span className="text-xs text-[var(--text-muted)] italic">No custom domain linked</span>
                )}
              </div>
            </div>

            {project.deployment?.domainDashboardUrl || (domain.defaultDash && project.deployment?.domainProvider !== 'none') ? (
              <a
                href={project.deployment?.domainDashboardUrl || domain.defaultDash}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[var(--bg-tertiary)] transition-all"
              >
                <span>Manage {domain.name} DNS</span>
                <span className="text-[10px] opacity-70">↗</span>
              </a>
            ) : (
              <div className="py-2 px-3 text-center text-xs text-[var(--text-muted)] italic">
                Default domain
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
