import { useState, useEffect } from 'react';
import axios from 'axios';
import { API, useAuth } from '@/App';
import { Users, Trash2 } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { toast } from 'sonner';

export default function TeamDashboard() {
  const { user } = useAuth();
  const [workload, setWorkload] = useState({});
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [selectedProject]);

  const fetchData = async () => {
    try {
      const projectsRes = await axios.get(`${API}/projects`);
      setProjects(projectsRes.data);

      const projectParam = selectedProject !== 'all' ? `?project_id=${selectedProject}` : '';
      const workloadRes = await axios.get(`${API}/dashboard/team-workload${projectParam}`);
      setWorkload(workloadRes.data);
    } catch (error) {
      toast.error('Failed to fetch team workload');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (userId, userName) => {
    try {
      await axios.delete(`${API}/users/${userId}`);
      toast.success(`User "${userName}" deleted successfully`);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to delete user');
    }
  };

  if (loading) {
    return <div className="text-[#94A3B8]">Loading...</div>;
  }

  const workloadArray = Object.values(workload);

  return (
    <div className="space-y-6 animate-fade-in" data-testid="team-dashboard-page">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-4xl font-bold text-white">Team Workload</h1>
          <p className="text-[#94A3B8] mt-2">Monitor team assignments and capacity</p>
        </div>
        <div className="w-64">
          <Select value={selectedProject} onValueChange={setSelectedProject}>
            <SelectTrigger className="bg-[#151921] border-[#2A2F3A] text-white" data-testid="project-filter-select">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-[#151921] border-[#2A2F3A]">
              <SelectItem value="all" data-testid="filter-all">All Projects</SelectItem>
              {projects.map((project) => (
                <SelectItem key={project.id} value={project.id} data-testid={`filter-${project.id}`}>
                  {project.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {workloadArray.length === 0 ? (
        <div className="bg-[#151921] border border-[#2A2F3A] rounded-lg p-12 text-center">
          <p className="text-[#94A3B8]">No team members found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {workloadArray.map((item) => {
            const teamUser = item.user;
            return (
              <div
                key={teamUser.id}
                className="bg-[#151921] border border-[#2A2F3A] rounded-lg p-6 hover-lift hover:border-[#3E4552] transition-all relative"
                data-testid={`team-member-card-${teamUser.id}`}
              >
                {user?.role === 'manager' && teamUser.id !== user.id && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <button
                        className="absolute top-4 right-4 p-2 hover:bg-[#EF4444]/20 rounded text-[#EF4444] transition-colors"
                        data-testid={`delete-user-${teamUser.id}`}
                      >
                        <Trash2 size={16} />
                      </button>
                    </AlertDialogTrigger>
                    <AlertDialogContent className="bg-[#151921] border-[#2A2F3A]">
                      <AlertDialogHeader>
                        <AlertDialogTitle className="text-white">Delete User</AlertDialogTitle>
                        <AlertDialogDescription className="text-[#94A3B8]">
                          Are you sure you want to delete "{teamUser.full_name}"? Their tasks and issues will be unassigned. This action cannot be undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel className="bg-[#20242D] border-[#2A2F3A] text-white hover:bg-[#2A2F3A]">Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          className="bg-[#EF4444] hover:bg-[#DC2626] text-white"
                          onClick={() => handleDeleteUser(teamUser.id, teamUser.full_name)}
                          data-testid={`confirm-delete-user-${teamUser.id}`}
                        >
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-full bg-[#5E6AD2] flex items-center justify-center text-white text-lg font-semibold">
                    {teamUser.full_name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-white">{teamUser.full_name}</h3>
                    <p className="text-sm text-[#94A3B8]">{teamUser.email}</p>
                    <span className="inline-block mt-2 px-3 py-1 bg-[#5E6AD2]/20 text-[#5E6AD2] text-xs rounded-full">
                      {teamUser.role}
                    </span>
                  </div>
                </div>
                <div className="mt-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-[#94A3B8]">Tasks</span>
                    <span className="text-lg font-semibold text-white">{item.tasks}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-[#94A3B8]">Issues</span>
                    <span className="text-lg font-semibold text-white">{item.issues}</span>
                  </div>
                  <div className="pt-3 border-t border-[#2A2F3A]">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-white">Total Workload</span>
                      <span className="text-xl font-bold text-[#5E6AD2]">{item.total}</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="bg-[#151921] border border-[#2A2F3A] rounded-lg p-6">
        <h2 className="text-xl font-semibold text-white mb-4">Team Statistics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center p-4 bg-[#0B0E14] rounded-lg">
            <div className="text-3xl font-bold text-white mb-2">{workloadArray.length}</div>
            <div className="text-sm text-[#94A3B8]">Team Members</div>
          </div>
          <div className="text-center p-4 bg-[#0B0E14] rounded-lg">
            <div className="text-3xl font-bold text-white mb-2">
              {workloadArray.reduce((sum, item) => sum + item.tasks, 0)}
            </div>
            <div className="text-sm text-[#94A3B8]">Total Tasks</div>
          </div>
          <div className="text-center p-4 bg-[#0B0E14] rounded-lg">
            <div className="text-3xl font-bold text-white mb-2">
              {workloadArray.reduce((sum, item) => sum + item.issues, 0)}
            </div>
            <div className="text-sm text-[#94A3B8]">Total Issues</div>
          </div>
        </div>
      </div>
    </div>
  );
}