import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import TLDR from './TLDR';
import Singularity from './Singularity';
import Planner from './Planner';
import LiftApp from './LiftApp';
import Pomodoro from './Pomodoro';
import AudioLibrary from './audio/AudioLibrary';
import { ProjectDetailView } from './projects/ProjectDetailView';
import { NewProjectModal } from './projects/NewProjectModal';
import { useAuth } from '../hooks/useAuth';
import {
  getProjectsApi,
  createProjectApi,
  updateProjectApi,
  deleteProjectApi,
  getPreferencesApi,
  updatePreferencesApi
} from '../utils/api';
import type { Project } from '../types';

export type TabType = 'home' | 'singularity' | 'planner' | 'lift' | 'pomodoro' | 'audio' | 'projects';

interface HomeProps {
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  onLogout: () => void;
}

interface NavItem {
  id: TabType;
  title: string;
  icon: string;
  tagline: string;
  color?: string;
}

const navItems: NavItem[] = [
  {
    id: 'home',
    title: 'Home',
    icon: '🏠',
    tagline: 'TLDR Dashboard'
  },
  {
    id: 'singularity',
    title: 'Singularity',
    icon: '●',
    color: '#a855f7',
    tagline: 'Task void'
  },
  {
    id: 'planner',
    title: 'Focus Planner',
    icon: '📓',
    tagline: 'Time-block planner'
  },
  {
    id: 'lift',
    title: 'Lift Tracker',
    icon: '🏋️‍♂️',
    tagline: 'StrongLifts counter'
  },
  {
    id: 'pomodoro',
    title: 'Pomodoro',
    icon: '⏱️',
    tagline: 'Focus & break cycles'
  },
  {
    id: 'audio',
    title: 'Audio Library',
    icon: '🎧',
    tagline: 'Audiobooks by source'
  }
];

export default function Home({ theme, toggleTheme, onLogout }: HomeProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  // Projects State (backed by Supabase)
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getProjectsApi(), getPreferencesApi()])
      .then(([{ projects: fetchedProjects }, { preferences }]) => {
        if (cancelled) return;
        setProjects(fetchedProjects);
        const savedId = preferences.selectedProjectId;
        if (savedId && fetchedProjects.some(p => p.id === savedId)) {
          setSelectedProjectId(savedId);
        } else {
          setSelectedProjectId(fetchedProjects.length > 0 ? fetchedProjects[0].id : null);
        }
      })
      .catch((err) => {
        console.error('Failed to load projects from database:', err);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const [isProjectsExpanded, setIsProjectsExpanded] = useState<boolean>(true);
  const [isNewProjectModalOpen, setIsNewProjectModalOpen] = useState<boolean>(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);

  const getTabFromPath = (path: string): TabType => {
    if (path.includes('projects')) return 'projects';
    if (path.includes('planner')) return 'planner';
    if (path.includes('lift')) return 'lift';
    if (path.includes('pomodoro')) return 'pomodoro';
    if (path.includes('audio')) return 'audio';
    if (path.includes('singularity')) return 'singularity';
    return 'home';
  };

  const activeTab = getTabFromPath(location.pathname);

  const handleSelectTab = (tab: TabType) => {
    navigate(`/${tab === 'home' ? '' : tab}`);
  };

  const handleSelectProject = (projectId: string) => {
    setSelectedProjectId(projectId);
    updatePreferencesApi({ selectedProjectId: projectId }).catch((err) => {
      console.error('Failed to save selected project:', err);
    });
    handleSelectTab('projects');
  };

  const handleOpenCreateModal = () => {
    setEditingProject(null);
    setIsNewProjectModalOpen(true);
  };

  const handleOpenEditModal = (project: Project) => {
    setEditingProject(project);
    setIsNewProjectModalOpen(true);
  };

  const handleSaveProject = async (data: Omit<Project, 'id' | 'createdAt'>, editingId?: string) => {
    try {
      if (editingId) {
        const { project: updatedProj } = await updateProjectApi(editingId, data);
        setProjects(prev => prev.map(p => (p.id === editingId ? updatedProj : p)));
      } else {
        const { project: newProj } = await createProjectApi(data);
        setProjects(prev => [...prev, newProj]);
        setSelectedProjectId(newProj.id);
        updatePreferencesApi({ selectedProjectId: newProj.id }).catch((err) => {
          console.error('Failed to save selected project:', err);
        });
        setIsProjectsExpanded(true);
        handleSelectTab('projects');
      }
    } catch (err) {
      console.error('Failed to save project:', err);
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    try {
      await deleteProjectApi(projectId);
      const updated = projects.filter(p => p.id !== projectId);
      setProjects(updated);
      if (selectedProjectId === projectId) {
        const nextId = updated.length > 0 ? updated[0].id : null;
        setSelectedProjectId(nextId);
        updatePreferencesApi({ selectedProjectId: nextId }).catch((err) => {
          console.error('Failed to update selected project:', err);
        });
      }
    } catch (err) {
      console.error('Failed to delete project:', err);
    }
  };

  const currentProject = projects.find(p => p.id === selectedProjectId) || (projects.length > 0 ? projects[0] : null);

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row bg-[var(--bg-primary)] text-[var(--text-main)]">
      {/* Left Sidebar Panel */}
      <aside className="w-full md:w-64 md:min-w-[16rem] md:max-w-[16rem] md:h-screen md:sticky md:top-0 bg-[var(--bg-secondary)] border-b md:border-b-0 md:border-r border-[var(--border-color)] flex flex-col justify-between shrink-0 p-4 z-20 overflow-y-auto">
        <div className="flex flex-col gap-5">
          {/* Brand / Logo */}
          <button
            type="button"
            onClick={() => handleSelectTab('home')}
            className="flex flex-col gap-0.5 px-2 py-1 text-left cursor-pointer transition-opacity hover:opacity-85"
            title="Go to Home"
          >
            <span className="home-logo text-3xl font-extrabold tracking-tight">amaze.</span>
            <span className="text-[11px] text-[var(--text-muted)] font-medium">Personal Utility Hub</span>
          </button>

          {/* Navigation Links */}
          <nav className="flex flex-col gap-1" aria-label="Main Navigation">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] px-2 mb-1">
              Apps & Utilities
            </span>

            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleSelectTab(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left cursor-pointer transition-all duration-200 border ${
                    isActive
                      ? 'bg-[var(--bg-tertiary)] border-[var(--color-accent)]/40 shadow-sm font-semibold'
                      : 'border-transparent hover:bg-[var(--bg-tertiary)]/60 text-[var(--text-muted)] hover:text-[var(--text-main)]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span 
                      className="text-base flex items-center justify-center w-6 text-center" 
                      style={item.color ? { color: item.color } : undefined}
                    >
                      {item.icon}
                    </span>
                    <div className="flex flex-col leading-tight">
                      <span className={`text-sm ${isActive ? 'text-[var(--text-main)]' : ''}`}>
                        {item.title}
                      </span>
                      <span className="text-[10px] text-[var(--text-muted)]">
                        {item.tagline}
                      </span>
                    </div>
                  </div>
                  {isActive && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent)] animate-pulse" />
                  )}
                </button>
              );
            })}

            {/* PROJECTS SECTION */}
            <div className="flex flex-col gap-1 mt-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] px-2 mb-1">
                Development
              </span>

              {/* Projects Dropdown Toggle Button */}
              <button
                type="button"
                onClick={() => {
                  setIsProjectsExpanded(prev => !prev);
                  if (activeTab !== 'projects') {
                    handleSelectTab('projects');
                  }
                }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left cursor-pointer transition-all duration-200 border ${
                  activeTab === 'projects'
                    ? 'bg-[var(--bg-tertiary)] border-[var(--color-accent)]/40 shadow-sm font-semibold'
                    : 'border-transparent hover:bg-[var(--bg-tertiary)]/60 text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-base flex items-center justify-center w-6 text-center">
                    📁
                  </span>
                  <div className="flex flex-col leading-tight">
                    <span className={`text-sm ${activeTab === 'projects' ? 'text-[var(--text-main)]' : ''}`}>
                      Projects
                    </span>
                    <span className="text-[10px] text-[var(--text-muted)]">
                      {projects.length} {projects.length === 1 ? 'project' : 'projects'}
                    </span>
                  </div>
                </div>
                <span className="text-[10px] text-[var(--text-muted)] transition-transform duration-200">
                  {isProjectsExpanded ? '▼' : '▶'}
                </span>
              </button>

              {/* Projects Sub-list */}
              {isProjectsExpanded && (
                <div className="flex flex-col gap-1 pl-3 my-1 border-l-2 border-[var(--border-color)] ml-3 animate-[fadeIn_0.15s_ease-out]">
                  {projects.map((proj) => {
                    const isProjActive = activeTab === 'projects' && selectedProjectId === proj.id;
                    return (
                      <button
                        key={proj.id}
                        onClick={() => handleSelectProject(proj.id)}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left text-xs cursor-pointer transition-all border ${
                          isProjActive
                            ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)] font-bold border-[var(--color-primary)]/30 shadow-xs'
                            : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-tertiary)]/50'
                        }`}
                      >
                        <span className="truncate flex items-center gap-1.5">
                          <span className="text-[10px]">💻</span>
                          <span className="truncate">{proj.name}</span>
                        </span>
                        {isProjActive && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-primary)] shrink-0" />
                        )}
                      </button>
                    );
                  })}

                  {/* Add New Project Button (The last one in the sub list) */}
                  <button
                    type="button"
                    onClick={handleOpenCreateModal}
                    className="w-full flex items-center justify-center gap-1.5 px-2 py-1.5 mt-1 rounded-lg text-xs font-semibold cursor-pointer border border-dashed border-[var(--border-color)] hover:border-[var(--color-primary)] text-[var(--text-muted)] hover:text-[var(--color-primary)] hover:bg-[var(--bg-tertiary)]/30 transition-all"
                  >
                    <span>➕</span>
                    <span>Add new project</span>
                  </button>
                </div>
              )}
            </div>
          </nav>
        </div>

        {/* Bottom Utility Controls */}
        <div className="flex flex-col gap-3 pt-4 border-t border-[var(--border-color)] mt-6 md:mt-0 shrink-0">
          {user?.email && (
            <div className="px-2 py-1 text-[11px] text-[var(--text-muted)] truncate flex items-center gap-1.5">
              <span>👤</span>
              <span className="truncate" title={user.email}>{user.email}</span>
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <button
              onClick={toggleTheme}
              className="btn btn-secondary flex-1 py-1.5 px-3 text-xs rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
              aria-label="Toggle theme"
            >
              <span>{theme === 'dark' ? '☀️' : '🌙'}</span>
              <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>

            <button
              onClick={onLogout}
              className="btn btn-secondary py-1.5 px-3 text-xs rounded-lg flex items-center justify-center gap-1.5 cursor-pointer text-red-500 hover:text-red-400"
              title="Sign Out"
            >
              <span>🚪</span>
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Dynamic Component Area */}
      <main className="flex-1 min-w-0 min-h-screen overflow-y-auto px-4 py-4 md:px-8 md:py-6">
        {activeTab === 'home' && (
          <div key="home" className="animate-[fadeIn_0.2s_ease-out]">
            <TLDR theme={theme} toggleTheme={toggleTheme} />
          </div>
        )}
        {activeTab === 'singularity' && (
          <div key="singularity" className="animate-[fadeIn_0.2s_ease-out]">
            <Singularity theme={theme} toggleTheme={toggleTheme} />
          </div>
        )}
        {activeTab === 'planner' && (
          <div key="planner" className="animate-[fadeIn_0.2s_ease-out]">
            <Planner theme={theme} toggleTheme={toggleTheme} />
          </div>
        )}
        {activeTab === 'lift' && (
          <div key="lift" className="animate-[fadeIn_0.2s_ease-out]">
            <LiftApp theme={theme} toggleTheme={toggleTheme} />
          </div>
        )}
        {activeTab === 'pomodoro' && (
          <div key="pomodoro" className="animate-[fadeIn_0.2s_ease-out]">
            <Pomodoro theme={theme} toggleTheme={toggleTheme} />
          </div>
        )}
        {activeTab === 'audio' && (
          <div key="audio" className="animate-[fadeIn_0.2s_ease-out]">
            <AudioLibrary />
          </div>
        )}
        {activeTab === 'projects' && (
          <div key="projects" className="animate-[fadeIn_0.2s_ease-out]">
            <ProjectDetailView
              project={currentProject}
              onEdit={handleOpenEditModal}
              onDelete={handleDeleteProject}
              onOpenNewModal={handleOpenCreateModal}
            />
          </div>
        )}
      </main>

      {/* New / Edit Project Modal */}
      <NewProjectModal
        key={editingProject ? `edit-${editingProject.id}` : 'new-project'}
        isOpen={isNewProjectModalOpen}
        onClose={() => setIsNewProjectModalOpen(false)}
        onSave={handleSaveProject}
        editingProject={editingProject}
      />
    </div>
  );
}
