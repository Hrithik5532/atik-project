import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { API, useAuth } from '@/App';
import { Plus, ChevronRight, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';

export default function TestCasesPage() {
  const { projectId } = useParams();
  const { user } = useAuth();
  const [project, setProject] = useState(null);
  const [testcases, setTestcases] = useState([]);
  const [phases, setPhases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [executeDialogOpen, setExecuteDialogOpen] = useState(false);
  const [selectedTestCase, setSelectedTestCase] = useState(null);

  const [title, setTitle] = useState('');
  const [steps, setSteps] = useState('');
  const [expectedResult, setExpectedResult] = useState('');
  const [phaseId, setPhaseId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [actualResult, setActualResult] = useState('');
  const [testStatus, setTestStatus] = useState('');

  useEffect(() => {
    fetchData();
  }, [projectId]);

  const fetchData = async () => {
    try {
      const [projectRes, testcasesRes, phasesRes] = await Promise.all([
        axios.get(`${API}/projects/${projectId}`),
        axios.get(`${API}/projects/${projectId}/testcases`),
        axios.get(`${API}/projects/${projectId}/phases`),
      ]);
      setProject(projectRes.data);
      setTestcases(testcasesRes.data);
      setPhases(phasesRes.data);
    } catch (error) {
      toast.error('Failed to fetch test cases');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTestCase = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await axios.post(`${API}/projects/${projectId}/testcases`, {
        title,
        steps,
        expected_result: expectedResult,
        phase_id: phaseId,
      });
      toast.success('Test case created successfully');
      setOpen(false);
      setTitle('');
      setSteps('');
      setExpectedResult('');
      setPhaseId('');
      fetchData();
    } catch (error) {
      toast.error('Failed to create test case');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExecuteTestCase = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await axios.patch(`${API}/testcases/${selectedTestCase.id}`, {
        actual_result: actualResult,
        status: testStatus,
      });
      toast.success('Test case executed successfully');
      setExecuteDialogOpen(false);
      setSelectedTestCase(null);
      setActualResult('');
      setTestStatus('');
      fetchData();
    } catch (error) {
      toast.error('Failed to execute test case');
    } finally {
      setSubmitting(false);
    }
  };

  const openExecuteDialog = (testcase) => {
    setSelectedTestCase(testcase);
    setActualResult(testcase.actual_result || '');
    setTestStatus(testcase.status);
    setExecuteDialogOpen(true);
  };

  if (loading) {
    return <div className="text-[#94A3B8]">Loading...</div>;
  }

  const statusColors = {
    pending: '#94A3B8',
    pass: '#10B981',
    fail: '#EF4444',
  };

  return (
    <div className="space-y-6 animate-fade-in" data-testid="testcases-page">
      <div className="flex items-center gap-2 text-sm text-[#94A3B8]">
        <Link to="/projects" className="hover:text-white" data-testid="breadcrumb-projects">Projects</Link>
        <ChevronRight size={16} />
        <Link to={`/projects/${projectId}`} className="hover:text-white" data-testid="breadcrumb-project">{project?.name}</Link>
        <ChevronRight size={16} />
        <span className="text-white">Test Cases</span>
      </div>

      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-4xl font-bold text-white">Test Cases</h1>
          <p className="text-[#94A3B8] mt-2">Create and execute test cases</p>
        </div>
        {user?.role === 'tester' && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="bg-[#5E6AD2] hover:bg-[#4F5AC0] text-white" data-testid="create-testcase-button">
                <Plus size={16} className="mr-2" />
                New Test Case
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-[#151921] border-[#2A2F3A]" data-testid="create-testcase-dialog">
              <DialogHeader>
                <DialogTitle className="text-white">Create New Test Case</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreateTestCase} className="space-y-4">
                <div>
                  <Label htmlFor="title" className="text-[#F8FAFC]">Title</Label>
                  <Input
                    id="title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="bg-[#0B0E14] border-[#2A2F3A] text-white mt-1"
                    required
                    data-testid="testcase-title-input"
                  />
                </div>
                <div>
                  <Label htmlFor="steps" className="text-[#F8FAFC]">Steps</Label>
                  <Textarea
                    id="steps"
                    value={steps}
                    onChange={(e) => setSteps(e.target.value)}
                    className="bg-[#0B0E14] border-[#2A2F3A] text-white mt-1"
                    rows={3}
                    required
                    data-testid="testcase-steps-input"
                  />
                </div>
                <div>
                  <Label htmlFor="expectedResult" className="text-[#F8FAFC]">Expected Result</Label>
                  <Textarea
                    id="expectedResult"
                    value={expectedResult}
                    onChange={(e) => setExpectedResult(e.target.value)}
                    className="bg-[#0B0E14] border-[#2A2F3A] text-white mt-1"
                    rows={2}
                    required
                    data-testid="testcase-expected-input"
                  />
                </div>
                <div>
                  <Label htmlFor="phaseId" className="text-[#F8FAFC]">Phase</Label>
                  <Select value={phaseId} onValueChange={setPhaseId}>
                    <SelectTrigger className="bg-[#0B0E14] border-[#2A2F3A] text-white mt-1" data-testid="testcase-phase-select">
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
                <Button
                  type="submit"
                  className="w-full bg-[#5E6AD2] hover:bg-[#4F5AC0] text-white"
                  disabled={submitting}
                  data-testid="submit-testcase-button"
                >
                  {submitting ? 'Creating...' : 'Create Test Case'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="space-y-3">
        {testcases.length === 0 ? (
          <div className="bg-[#151921] border border-[#2A2F3A] rounded-lg p-12 text-center">
            <p className="text-[#94A3B8] mb-4">No test cases yet</p>
            {user?.role === 'tester' && (
              <Button
                onClick={() => setOpen(true)}
                className="bg-[#5E6AD2] hover:bg-[#4F5AC0] text-white"
                data-testid="create-first-testcase-button"
              >
                <Plus size={16} className="mr-2" />
                Create First Test Case
              </Button>
            )}
          </div>
        ) : (
          testcases.map((testcase) => {
            const phase = phases.find(p => p.id === testcase.phase_id);
            return (
              <div
                key={testcase.id}
                className="bg-[#151921] border border-[#2A2F3A] rounded-lg p-6 hover:border-[#3E4552] transition-colors"
                data-testid={`testcase-card-${testcase.id}`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-semibold text-white">{testcase.title}</h3>
                      <span
                        className="status-badge px-2 py-1 rounded text-xs flex items-center gap-1"
                        style={{
                          backgroundColor: `${statusColors[testcase.status]}20`,
                          color: statusColors[testcase.status],
                        }}
                      >
                        {testcase.status === 'pass' && <CheckCircle size={12} />}
                        {testcase.status === 'fail' && <XCircle size={12} />}
                        {testcase.status}
                      </span>
                    </div>
                    <div className="space-y-2 mb-3">
                      <div>
                        <p className="text-xs text-[#94A3B8] mb-1">Steps:</p>
                        <p className="text-sm text-white">{testcase.steps}</p>
                      </div>
                      <div>
                        <p className="text-xs text-[#94A3B8] mb-1">Expected Result:</p>
                        <p className="text-sm text-white">{testcase.expected_result}</p>
                      </div>
                      {testcase.actual_result && (
                        <div>
                          <p className="text-xs text-[#94A3B8] mb-1">Actual Result:</p>
                          <p className="text-sm text-white">{testcase.actual_result}</p>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-4 text-xs text-[#94A3B8]">
                      {phase && <span>Phase: {phase.name}</span>}
                      {testcase.executed_at && (
                        <span>Executed: {new Date(testcase.executed_at).toLocaleDateString()}</span>
                      )}
                    </div>
                  </div>
                  {user?.role === 'tester' && (
                    <Button
                      onClick={() => openExecuteDialog(testcase)}
                      className="bg-[#5E6AD2] hover:bg-[#4F5AC0] text-white"
                      data-testid={`execute-testcase-${testcase.id}`}
                    >
                      Execute
                    </Button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {selectedTestCase && (
        <Dialog open={executeDialogOpen} onOpenChange={setExecuteDialogOpen}>
          <DialogContent className="bg-[#151921] border-[#2A2F3A]" data-testid="execute-testcase-dialog">
            <DialogHeader>
              <DialogTitle className="text-white">Execute Test Case</DialogTitle>
            </DialogHeader>
            <div className="mb-4">
              <h3 className="text-white font-medium mb-2">{selectedTestCase.title}</h3>
              <div className="space-y-2">
                <div>
                  <p className="text-xs text-[#94A3B8]">Steps:</p>
                  <p className="text-sm text-white">{selectedTestCase.steps}</p>
                </div>
                <div>
                  <p className="text-xs text-[#94A3B8]">Expected Result:</p>
                  <p className="text-sm text-white">{selectedTestCase.expected_result}</p>
                </div>
              </div>
            </div>
            <form onSubmit={handleExecuteTestCase} className="space-y-4">
              <div>
                <Label htmlFor="actualResult" className="text-[#F8FAFC]">Actual Result</Label>
                <Textarea
                  id="actualResult"
                  value={actualResult}
                  onChange={(e) => setActualResult(e.target.value)}
                  className="bg-[#0B0E14] border-[#2A2F3A] text-white mt-1"
                  rows={3}
                  required
                  data-testid="actual-result-input"
                />
              </div>
              <div>
                <Label htmlFor="testStatus" className="text-[#F8FAFC]">Status</Label>
                <Select value={testStatus} onValueChange={setTestStatus}>
                  <SelectTrigger className="bg-[#0B0E14] border-[#2A2F3A] text-white mt-1" data-testid="test-status-select">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#151921] border-[#2A2F3A]">
                    <SelectItem value="pass" data-testid="status-pass">Pass</SelectItem>
                    <SelectItem value="fail" data-testid="status-fail">Fail</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button
                type="submit"
                className="w-full bg-[#5E6AD2] hover:bg-[#4F5AC0] text-white"
                disabled={submitting}
                data-testid="submit-execution-button"
              >
                {submitting ? 'Saving...' : 'Save Results'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}