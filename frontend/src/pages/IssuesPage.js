import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { API, useAuth } from '@/App';
import { Plus, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';

export default function IssuesPage() {
  const { projectId } = useParams();
  const { user } = useAuth();
  const [project, setProject] = useState(null);
  const [issues, setIssues] = useState([]);
  const [phases, setPhases] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState('medium');
  const [phaseId, setPhaseId] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchData();
  }, [projectId]);

  const fetchData = async () => {
    try {
      const [projectRes, issuesRes, phasesRes, usersRes] = await Promise.all([
        axios.get(`${API}/projects/${projectId}`),
        axios.get(`${API}/projects/${projectId}/issues`),
        axios.get(`${API}/projects/${projectId}/phases`),
        axios.get(`${API}/users`),
      ]);
      setProject(projectRes.data);
      setIssues(issuesRes.data);
      setPhases(phasesRes.data);
      setUsers(usersRes.data);
    } catch (error) {
      toast.error('Failed to fetch issues');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateIssue = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await axios.post(`${API}/projects/${projectId}/issues`, {
        title,
        description,
        severity,
        phase_id: phaseId,
        assigned_to: assignedTo || null,
      });
      toast.success('Issue created successfully');
      setOpen(false);
      setTitle('');
      setDescription('');
      setSeverity('medium');
      setPhaseId('');
      setAssignedTo('');
      fetchData();
    } catch (error) {
      toast.error('Failed to create issue');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (issueId, newStatus) => {
    try {
      await axios.patch(`${API}/issues/${issueId}`, { status: newStatus });
      toast.success('Issue status updated');
      fetchData();
    } catch (error) {
      toast.error('Failed to update issue');
    }
  };

  if (loading) {
    return <div className="text-[#94A3B8]">Loading...</div>;
  }

  const severityColors = {
    low: '#94A3B8',
    medium: '#F59E0B',
    high: '#EF4444',
    critical: '#DC2626',
  };

  const statusColors = {
    open: '#3B82F6',
    inprogress: '#F59E0B',
    resolved: '#10B981',
    closed: '#94A3B8',
  };

  return (
    <div className="space-y-6 animate-fade-in" data-testid="issues-page">
      <div className="flex items-center gap-2 text-sm text-[#94A3B8]">
        <Link to="/projects" className="hover:text-white" data-testid="breadcrumb-projects">Projects</Link>
        <ChevronRight size={16} />
        <Link to={`/projects/${projectId}`} className="hover:text-white" data-testid="breadcrumb-project">{project?.name}</Link>
        <ChevronRight size={16} />
        <span className="text-white">Issues</span>
      </div>

      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-4xl font-bold text-white">Issues & Bugs</h1>
          <p className="text-[#94A3B8] mt-2">Track and manage all project issues</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-[#5E6AD2] hover:bg-[#4F5AC0] text-white" data-testid="create-issue-button">
              <Plus size={16} className="mr-2" />
              Report Issue
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[#151921] border-[#2A2F3A]" data-testid="create-issue-dialog">
            <DialogHeader>
              <DialogTitle className="text-white">Report New Issue</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateIssue} className="space-y-4">
              <div>
                <Label htmlFor="title" className="text-[#F8FAFC]">Title</Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="bg-[#0B0E14] border-[#2A2F3A] text-white mt-1"
                  required
                  data-testid="issue-title-input"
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
                  required
                  data-testid="issue-description-input"
                />
              </div>
              <div>
                <Label htmlFor="severity" className="text-[#F8FAFC]">Severity</Label>
                <Select value={severity} onValueChange={setSeverity}>
                  <SelectTrigger className="bg-[#0B0E14] border-[#2A2F3A] text-white mt-1" data-testid="issue-severity-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#151921] border-[#2A2F3A]">
                    <SelectItem value="low" data-testid="severity-low">Low</SelectItem>
                    <SelectItem value="medium" data-testid="severity-medium">Medium</SelectItem>
                    <SelectItem value="high" data-testid="severity-high">High</SelectItem>
                    <SelectItem value="critical" data-testid="severity-critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="phaseId" className="text-[#F8FAFC]">Phase</Label>
                <Select value={phaseId} onValueChange={setPhaseId}>
                  <SelectTrigger className="bg-[#0B0E14] border-[#2A2F3A] text-white mt-1" data-testid="issue-phase-select">
                    <SelectValue placeholder="Select phase" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#151921] border-[#2A2F3A]">
                    {phases.map((phase) => (
                      <SelectItem key={phase.id} value={phase.id} data-testid={`phase-${phase.id}`}>
                        {phase.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="assignedTo" className="text-[#F8FAFC]">Assign To (Developer)</Label>
                <Select value={assignedTo} onValueChange={setAssignedTo}>
                  <SelectTrigger className="bg-[#0B0E14] border-[#2A2F3A] text-white mt-1" data-testid="issue-assign-select">
                    <SelectValue placeholder="Select developer" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#151921] border-[#2A2F3A]">
                    {users.filter(u => u.role === 'developer').map((u) => (
                      <SelectItem key={u.id} value={u.id} data-testid={`assign-dev-${u.id}`}>
                        {u.full_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                type="submit"
                className="w-full bg-[#5E6AD2] hover:bg-[#4F5AC0] text-white"
                disabled={submitting}
                data-testid="submit-issue-button"
              >
                {submitting ? 'Creating...' : 'Report Issue'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-3">
        {issues.length === 0 ? (
          <div className="bg-[#151921] border border-[#2A2F3A] rounded-lg p-12 text-center">
            <p className="text-[#94A3B8] mb-4">No issues reported yet</p>
            <Button
              onClick={() => setOpen(true)}
              className="bg-[#5E6AD2] hover:bg-[#4F5AC0] text-white"
              data-testid="create-first-issue-button"
            >
              <Plus size={16} className="mr-2" />
              Report First Issue
            </Button>
          </div>
        ) : (
          issues.map((issue) => {
            const assignee = users.find(u => u.id === issue.assigned_to);
            const reporter = users.find(u => u.id === issue.reported_by);
            const phase = phases.find(p => p.id === issue.phase_id);
            return (
              <div
                key={issue.id}
                className="bg-[#151921] border border-[#2A2F3A] rounded-lg p-6 hover:border-[#3E4552] transition-colors"
                data-testid={`issue-card-${issue.id}`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-semibold text-white">{issue.title}</h3>
                      <span
                        className="status-badge px-2 py-1 rounded text-xs"
                        style={{
                          backgroundColor: `${severityColors[issue.severity]}20`,
                          color: severityColors[issue.severity],
                        }}
                      >
                        {issue.severity}
                      </span>
                      <span
                        className="status-badge px-2 py-1 rounded text-xs"
                        style={{
                          backgroundColor: `${statusColors[issue.status]}20`,
                          color: statusColors[issue.status],
                        }}
                      >
                        {issue.status}
                      </span>
                    </div>
                    <p className="text-[#94A3B8] text-sm mb-3">{issue.description}</p>
                    <div className="flex items-center gap-4 text-xs text-[#94A3B8]">
                      {phase && <span>Phase: {phase.name}</span>}
                      {reporter && <span>Reported by: {reporter.full_name}</span>}
                      {assignee && <span>Assigned to: {assignee.full_name}</span>}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {issue.status === 'open' && user?.role === 'developer' && (
                      <Button
                        size="sm"
                        onClick={() => handleUpdateStatus(issue.id, 'inprogress')}
                        className="bg-[#F59E0B] hover:bg-[#D97706] text-white"
                        data-testid={`start-issue-${issue.id}`}
                      >
                        Start
                      </Button>
                    )}
                    {issue.status === 'inprogress' && user?.role === 'developer' && (
                      <Button
                        size="sm"
                        onClick={() => handleUpdateStatus(issue.id, 'resolved')}
                        className="bg-[#10B981] hover:bg-[#059669] text-white"
                        data-testid={`resolve-issue-${issue.id}`}
                      >
                        Resolve
                      </Button>
                    )}
                    {issue.status === 'resolved' && user?.role === 'tester' && (
                      <Button
                        size="sm"
                        onClick={() => handleUpdateStatus(issue.id, 'closed')}
                        className="bg-[#5E6AD2] hover:bg-[#4F5AC0] text-white"
                        data-testid={`close-issue-${issue.id}`}
                      >
                        Close
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}