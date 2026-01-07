import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { API, useAuth } from '@/App';
import { Plus, ChevronRight, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { toast } from 'sonner';

export default function ProjectDetail() {
  const { projectId } = useParams();
  const { user } = useAuth();
  const [project, setProject] = useState(null);
  const [phases, setPhases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [version, setVersion] = useState('');
  const [type, setType] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchData();
  }, [projectId]);

  const fetchData = async () => {
    try {
      const [projectRes, phasesRes] = await Promise.all([
        axios.get(`${API}/projects/${projectId}`),
        axios.get(`${API}/projects/${projectId}/phases`),
      ]);
      setProject(projectRes.data);
      setPhases(phasesRes.data);
    } catch (error) {
      toast.error('Failed to fetch project details');
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePhase = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await axios.post(`${API}/projects/${projectId}/phases`, { name, version, type });
      toast.success('Phase created successfully');
      setOpen(false);
      setName('');
      setVersion('');
      setType('');
      fetchData();
    } catch (error) {
      toast.error('Failed to create phase');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeletePhase = async (phaseId, phaseName) => {
    try {
      await axios.delete(`${API}/phases/${phaseId}`);
      toast.success(`Phase "${phaseName}" deleted successfully`);
      fetchData();
    } catch (error) {
      toast.error('Failed to delete phase');
    }
  };

  if (loading) {
    return <div className="text-[#94A3B8]">Loading...</div>;
  }

  const phaseTypeColors = {
    initial: '#3B82F6',
    development: '#F59E0B',
    staging: '#8B5CF6',
    production: '#10B981',
  };

  return (
    <div className="space-y-6 animate-fade-in" data-testid="project-detail-page">
      <div className="flex items-center gap-2 text-sm text-[#94A3B8]">
        <Link to="/projects" className="hover:text-white" data-testid="breadcrumb-projects">Projects</Link>
        <ChevronRight size={16} />
        <span className="text-white">{project?.name}</span>
      </div>

      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-4xl font-bold text-white">{project?.name}</h1>
          {project?.description && (
            <p className="text-[#94A3B8] mt-2">{project.description}</p>
          )}
        </div>
        {user?.role === 'manager' && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="bg-[#5E6AD2] hover:bg-[#4F5AC0] text-white" data-testid="create-phase-button">
                <Plus size={16} className="mr-2" />
                New Phase
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-[#151921] border-[#2A2F3A]" data-testid="create-phase-dialog">
              <DialogHeader>
                <DialogTitle className="text-white">Create New Phase</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreatePhase} className="space-y-4">
                <div>
                  <Label htmlFor="name" className="text-[#F8FAFC]">Phase Name</Label>
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="bg-[#0B0E14] border-[#2A2F3A] text-white mt-1"
                    required
                    data-testid="phase-name-input"
                  />
                </div>
                <div>
                  <Label htmlFor="version" className="text-[#F8FAFC]">Version (Optional)</Label>
                  <Input
                    id="version"
                    value={version}
                    onChange={(e) => setVersion(e.target.value)}
                    className="bg-[#0B0E14] border-[#2A2F3A] text-white mt-1"
                    placeholder="V1.0"
                    data-testid="phase-version-input"
                  />
                </div>
                <div>
                  <Label htmlFor="type" className="text-[#F8FAFC]">Type</Label>
                  <Select value={type} onValueChange={setType}>
                    <SelectTrigger className="bg-[#0B0E14] border-[#2A2F3A] text-white mt-1" data-testid="phase-type-select">
                      <SelectValue placeholder="Select phase type" />
                    </SelectTrigger>
                    <SelectContent className="bg-[#151921] border-[#2A2F3A]">
                      <SelectItem value="initial" data-testid="phase-type-initial">Initial</SelectItem>
                      <SelectItem value="development" data-testid="phase-type-development">Development</SelectItem>
                      <SelectItem value="staging" data-testid="phase-type-staging">Staging</SelectItem>
                      <SelectItem value="production" data-testid="phase-type-production">Production</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  type="submit"
                  className="w-full bg-[#5E6AD2] hover:bg-[#4F5AC0] text-white"
                  disabled={submitting}
                  data-testid="submit-phase-button"
                >
                  {submitting ? 'Creating...' : 'Create Phase'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="flex gap-4">
        <Link
          to={`/projects/${projectId}/issues`}
          className="px-4 py-2 bg-[#151921] border border-[#2A2F3A] rounded-md text-[#94A3B8] hover:text-white hover:border-[#3E4552] transition-colors"
          data-testid="view-issues-link"
        >
          View Issues
        </Link>
        <Link
          to={`/projects/${projectId}/testcases`}
          className="px-4 py-2 bg-[#151921] border border-[#2A2F3A] rounded-md text-[#94A3B8] hover:text-white hover:border-[#3E4552] transition-colors"
          data-testid="view-testcases-link"
        >
          View Test Cases
        </Link>
      </div>

      <div>
        <h2 className="text-2xl font-semibold text-white mb-4">Phases</h2>
        {phases.length === 0 ? (
          <div className="bg-[#151921] border border-[#2A2F3A] rounded-lg p-12 text-center">
            <p className="text-[#94A3B8] mb-4">No phases yet</p>
            {user?.role === 'manager' && (
              <Button
                onClick={() => setOpen(true)}
                className="bg-[#5E6AD2] hover:bg-[#4F5AC0] text-white"
                data-testid="create-first-phase-button"
              >
                <Plus size={16} className="mr-2" />
                Create First Phase
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {phases.map((phase) => (
              <div
                key={phase.id}
                className="block bg-[#151921] border border-[#2A2F3A] rounded-lg p-6 hover-lift hover:border-[#3E4552] transition-all relative"
                data-testid={`phase-card-${phase.id}`}
              >
                <Link to={`/projects/${projectId}/phases/${phase.id}`}>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-xl font-semibold text-white">{phase.name}</h3>
                    {phase.version && (
                      <span className="status-badge px-2 py-1 bg-[#20242D] text-[#94A3B8] rounded-full text-xs">
                        {phase.version}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className="status-badge px-3 py-1 rounded-full text-xs font-medium"
                      style={{
                        backgroundColor: `${phaseTypeColors[phase.type]}20`,
                        color: phaseTypeColors[phase.type],
                      }}
                    >
                      {phase.type}
                    </span>
                  </div>
                </Link>
                {user?.role === 'manager' && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <button
                        className="absolute top-4 right-4 p-2 hover:bg-[#EF4444]/20 rounded text-[#EF4444] transition-colors"
                        onClick={(e) => e.stopPropagation()}
                        data-testid={`delete-phase-${phase.id}`}
                      >
                        <Trash2 size={16} />
                      </button>
                    </AlertDialogTrigger>
                    <AlertDialogContent className="bg-[#151921] border-[#2A2F3A]">
                      <AlertDialogHeader>
                        <AlertDialogTitle className="text-white">Delete Phase</AlertDialogTitle>
                        <AlertDialogDescription className="text-[#94A3B8]">
                          Are you sure you want to delete "{phase.name}"? This will also delete all tasks, issues, and test cases in this phase. This action cannot be undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel className="bg-[#20242D] border-[#2A2F3A] text-white hover:bg-[#2A2F3A]">Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          className="bg-[#EF4444] hover:bg-[#DC2626] text-white"
                          onClick={() => handleDeletePhase(phase.id, phase.name)}
                          data-testid={`confirm-delete-phase-${phase.id}`}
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
    </div>
  );
}