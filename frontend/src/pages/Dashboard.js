import { useState, useEffect } from 'react';
import axios from 'axios';
import { API, useAuth } from '@/App';
import { Link } from 'react-router-dom';
import { FolderKanban, CheckSquare, Bug, TrendingUp } from 'lucide-react';

export default function Dashboard() {
  const { user } = useAuth();
  const [overview, setOverview] = useState(null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [overviewRes, projectsRes] = await Promise.all([
        axios.get(`${API}/dashboard/overview`),
        axios.get(`${API}/projects`),
      ]);
      setOverview(overviewRes.data);
      setProjects(projectsRes.data.slice(0, 5));
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-[#94A3B8]">Loading...</div>;
  }

  const stats = [
    { label: 'Total Projects', value: overview?.projects_count || 0, icon: FolderKanban, color: '#5E6AD2' },
    { label: 'My Tasks', value: overview?.my_tasks || 0, icon: CheckSquare, color: '#10B981' },
    { label: 'My Issues', value: overview?.my_issues || 0, icon: Bug, color: '#EF4444' },
    { label: 'Open Issues', value: overview?.open_issues_count || 0, icon: TrendingUp, color: '#F59E0B' },
  ];

  return (
    <div className="space-y-6 animate-fade-in" data-testid="dashboard-page">
      <div>
        <h1 className="text-4xl font-bold text-white">Welcome back, {user?.full_name}</h1>
        <p className="text-[#94A3B8] mt-2">Here's what's happening with your projects</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div
              key={index}
              className="bg-[#151921] border border-[#2A2F3A] rounded-lg p-6 hover-lift hover:border-[#3E4552] transition-all"
              data-testid={`stat-card-${stat.label.toLowerCase().replace(/\s+/g, '-')}`}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="p-2 rounded-lg" style={{ backgroundColor: `${stat.color}20` }}>
                  <Icon size={24} style={{ color: stat.color }} />
                </div>
              </div>
              <p className="text-3xl font-bold text-white">{stat.value}</p>
              <p className="text-sm text-[#94A3B8] mt-1">{stat.label}</p>
            </div>
          );
        })}
      </div>

      <div className="bg-[#151921] border border-[#2A2F3A] rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-white">Recent Projects</h2>
          <Link
            to="/projects"
            className="text-[#5E6AD2] text-sm hover:underline"
            data-testid="view-all-projects-link"
          >
            View All
          </Link>
        </div>
        {projects.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-[#94A3B8] mb-4">No projects yet</p>
            <Link to="/projects" className="text-[#5E6AD2] hover:underline" data-testid="create-first-project-link">
              Create your first project
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {projects.map((project) => (
              <Link
                key={project.id}
                to={`/projects/${project.id}`}
                className="block p-4 border border-[#2A2F3A] rounded-lg hover:bg-[#20242D] hover:border-[#3E4552] transition-all"
                data-testid={`project-card-${project.id}`}
              >
                <h3 className="text-white font-medium">{project.name}</h3>
                {project.description && (
                  <p className="text-[#94A3B8] text-sm mt-1">{project.description}</p>
                )}
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-xs text-[#94A3B8]">
                    Created {new Date(project.created_at).toLocaleDateString()}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}