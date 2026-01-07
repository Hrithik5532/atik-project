import { useState, useEffect } from 'react';
import axios from 'axios';
import { API, useAuth } from '@/App';
import { Link } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { toast } from 'sonner';

export default function Projects() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      const response = await axios.get(`${API}/projects`);
      setProjects(response.data);
    } catch (error) {
      toast.error('Failed to fetch projects');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await axios.post(`${API}/projects`, { name, description });
      toast.success('Project created successfully');
      setOpen(false);
      setName('');
      setDescription('');
      fetchProjects();
    } catch (error) {
      toast.error('Failed to create project');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (projectId, projectName) => {
    try {
      await axios.delete(`${API}/projects/${projectId}`);
      toast.success(`Project "${projectName}" deleted successfully`);
      fetchProjects();
    } catch (error) {
      toast.error('Failed to delete project');
    }
  };

  if (loading) {
    return <div className="text-[#94A3B8]">Loading...</div>;
  }

  return (
    <div className="space-y-6 animate-fade-in" data-testid="projects-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-white">Projects</h1>
          <p className="text-[#94A3B8] mt-2">Manage all your projects</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-[#5E6AD2] hover:bg-[#4F5AC0] text-white" data-testid="create-project-button">
              <Plus size={16} className="mr-2" />
              New Project
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[#151921] border-[#2A2F3A]" data-testid="create-project-dialog">
            <DialogHeader>
              <DialogTitle className="text-white">Create New Project</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <Label htmlFor="name" className="text-[#F8FAFC]">Project Name</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="bg-[#0B0E14] border-[#2A2F3A] text-white mt-1"
                  required
                  data-testid="project-name-input"
                />
              </div>
              <div>
                <Label htmlFor="description" className="text-[#F8FAFC]">Description</Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="bg-[#0B0E14] border-[#2A2F3A] text-white mt-1"
                  rows={3}
                  data-testid="project-description-input"
                />
              </div>
              <Button
                type="submit"
                className="w-full bg-[#5E6AD2] hover:bg-[#4F5AC0] text-white"
                disabled={submitting}
                data-testid="submit-project-button"
              >
                {submitting ? 'Creating...' : 'Create Project'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {projects.length === 0 ? (
        <div className="bg-[#151921] border border-[#2A2F3A] rounded-lg p-12 text-center">
          <p className="text-[#94A3B8] mb-4">No projects yet</p>
          <Button
            onClick={() => setOpen(true)}
            className="bg-[#5E6AD2] hover:bg-[#4F5AC0] text-white"
            data-testid="create-first-project-button"
          >
            <Plus size={16} className="mr-2" />
            Create Your First Project
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((project) => (
            <div
              key={project.id}
              className="block bg-[#151921] border border-[#2A2F3A] rounded-lg p-6 hover-lift hover:border-[#3E4552] transition-all relative"
              data-testid={`project-card-${project.id}`}
            >
              <Link to={`/projects/${project.id}`}>
                <h3 className="text-xl font-semibold text-white mb-2">{project.name}</h3>
                {project.description && (
                  <p className="text-[#94A3B8] text-sm mb-4">{project.description}</p>
                )}
                <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                  <span>Created {new Date(project.created_at).toLocaleDateString()}</span>
                  <span className="status-badge px-2 py-1 bg-emerald-500/10 text-emerald-400 rounded-full">
                    {project.status}
                  </span>
                </div>
              </Link>
              {user?.role === 'manager' && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <button
                      className="absolute top-4 right-4 p-2 hover:bg-[#EF4444]/20 rounded text-[#EF4444] transition-colors"
                      onClick={(e) => e.stopPropagation()}
                      data-testid={`delete-project-${project.id}`}
                    >
                      <Trash2 size={16} />
                    </button>
                  </AlertDialogTrigger>
                  <AlertDialogContent className="bg-[#151921] border-[#2A2F3A]">
                    <AlertDialogHeader>
                      <AlertDialogTitle className="text-white">Delete Project</AlertDialogTitle>
                      <AlertDialogDescription className="text-[#94A3B8]">
                        Are you sure you want to delete "{project.name}"? This will also delete all phases, tasks, issues, and test cases. This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel className="bg-[#20242D] border-[#2A2F3A] text-white hover:bg-[#2A2F3A]">Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        className="bg-[#EF4444] hover:bg-[#DC2626] text-white"
                        onClick={() => handleDelete(project.id, project.name)}
                        data-testid={`confirm-delete-project-${project.id}`}
                      >
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}