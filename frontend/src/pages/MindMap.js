import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API } from '@/App';
import ReactFlow, { 
  Background, 
  Controls, 
  MiniMap,
  useNodesState,
  useEdgesState,
  MarkerType,
  Position
} from 'reactflow';
import 'reactflow/dist/style.css';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FolderKanban, GitBranch, CheckSquare, Bug, FileCheck, Users, Calendar, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

export default function MindMap() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [projectData, setProjectData] = useState(null);
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  useEffect(() => {
    fetchProjects();
  }, []);

  useEffect(() => {
    if (selectedProject) {
      buildMindMap(selectedProject);
    }
  }, [selectedProject]);

  const fetchProjects = async () => {
    try {
      const response = await axios.get(`${API}/projects`);
      setProjects(response.data);
      if (response.data.length > 0) {
        setSelectedProject(response.data[0].id);
      }
    } catch (error) {
      toast.error('Failed to fetch projects');
    } finally {
      setLoading(false);
    }
  };

  const buildMindMap = async (projectId) => {
    try {
      const [projectRes, phasesRes, tasksRes, issuesRes, testcasesRes, usersRes] = await Promise.all([
        axios.get(`${API}/projects/${projectId}`),
        axios.get(`${API}/projects/${projectId}/phases`),
        axios.get(`${API}/projects/${projectId}/tasks`),
        axios.get(`${API}/projects/${projectId}/issues`),
        axios.get(`${API}/projects/${projectId}/testcases`),
        axios.get(`${API}/users`),
      ]);

      const project = projectRes.data;
      const phases = phasesRes.data;
      const tasks = tasksRes.data;
      const issues = issuesRes.data;
      const testcases = testcasesRes.data;
      const users = usersRes.data;

      setProjectData({ project, phases, tasks, issues, testcases, users });

      const newNodes = [];
      const newEdges = [];

      // Calculate statistics
      const totalTasks = tasks.length;
      const completedTasks = tasks.filter(t => t.status === 'done').length;
      const totalIssues = issues.length;
      const openIssues = issues.filter(i => i.status === 'open').length;
      const totalTestCases = testcases.length;
      const passedTests = testcases.filter(tc => tc.status === 'pass').length;

      // Root project node - centered at top
      newNodes.push({
        id: `project-${project.id}`,
        type: 'projectNode',
        position: { x: 500, y: 50 },
        data: { 
          label: project.name,
          description: project.description,
          stats: {
            phases: phases.length,
            tasks: `${completedTasks}/${totalTasks}`,
            issues: `${openIssues}/${totalIssues}`,
            tests: `${passedTests}/${totalTestCases}`
          },
          onClick: () => navigate(`/projects/${project.id}`)
        },
        sourcePosition: Position.Bottom,
      });

      if (phases.length === 0) {
        // Show empty state
        newNodes.push({
          id: 'empty-state',
          type: 'emptyNode',
          position: { x: 450, y: 300 },
          data: { 
            message: 'No phases created yet. Create a phase to see the project structure.',
            onClick: () => navigate(`/projects/${project.id}`)
          },
        });
        
        newEdges.push({
          id: 'edge-project-empty',
          source: `project-${project.id}`,
          target: 'empty-state',
          type: 'straight',
          style: { stroke: '#94A3B8', strokeDasharray: '5,5' },
        });
      } else {
        // Position phases in a horizontal layout
        const phaseSpacing = 400;
        const startX = 150 + ((phases.length - 1) * phaseSpacing) / 2;

        phases.forEach((phase, phaseIndex) => {
          const phaseX = startX + (phaseIndex * phaseSpacing);
          const phaseY = 300;

          const phaseTasks = tasks.filter(t => t.phase_id === phase.id);
          const phaseIssues = issues.filter(i => i.phase_id === phase.id);
          const phaseTestcases = testcases.filter(tc => tc.phase_id === phase.id);

          const phaseCompletedTasks = phaseTasks.filter(t => t.status === 'done').length;
          const phaseOpenIssues = phaseIssues.filter(i => i.status !== 'closed').length;
          const phasePassedTests = phaseTestcases.filter(tc => tc.status === 'pass').length;

          // Phase node
          newNodes.push({
            id: `phase-${phase.id}`,
            type: 'phaseNode',
            position: { x: phaseX, y: phaseY },
            data: {
              label: phase.name,
              version: phase.version,
              type: phase.type,
              stats: {
                tasks: `${phaseCompletedTasks}/${phaseTasks.length}`,
                issues: phaseOpenIssues,
                tests: `${phasePassedTests}/${phaseTestcases.length}`
              },
              onClick: () => navigate(`/projects/${projectId}/phases/${phase.id}`)
            },
            sourcePosition: Position.Bottom,
            targetPosition: Position.Top,
          });

          // Connect project to phase
          newEdges.push({
            id: `edge-project-phase-${phase.id}`,
            source: `project-${project.id}`,
            target: `phase-${phase.id}`,
            type: 'smoothstep',
            animated: true,
            style: { stroke: '#5E6AD2', strokeWidth: 2 },
            markerEnd: { type: MarkerType.ArrowClosed, color: '#5E6AD2', width: 20, height: 20 },
          });

          // Create summary nodes for each category
          let categoryY = phaseY + 200;

          // Tasks summary node
          if (phaseTasks.length > 0) {
            newNodes.push({
              id: `tasks-summary-${phase.id}`,
              type: 'summaryNode',
              position: { x: phaseX - 250, y: categoryY },
              data: {
                label: 'Tasks',
                icon: CheckSquare,
                count: phaseTasks.length,
                items: phaseTasks.slice(0, 5).map(t => ({
                  id: t.id,
                  title: t.title,
                  status: t.status,
                  priority: t.priority,
                  assignee: users.find(u => u.id === t.assigned_to)?.full_name
                })),
                moreCount: phaseTasks.length > 5 ? phaseTasks.length - 5 : 0,
                statusBreakdown: {
                  todo: phaseTasks.filter(t => t.status === 'todo').length,
                  inprogress: phaseTasks.filter(t => t.status === 'inprogress').length,
                  blocked: phaseTasks.filter(t => t.status === 'blocked').length,
                  done: phaseTasks.filter(t => t.status === 'done').length,
                },
                onClick: () => navigate(`/projects/${projectId}/phases/${phase.id}`)
              },
              targetPosition: Position.Top,
            });

            newEdges.push({
              id: `edge-phase-tasks-${phase.id}`,
              source: `phase-${phase.id}`,
              target: `tasks-summary-${phase.id}`,
              type: 'smoothstep',
              style: { stroke: '#3B82F6', strokeWidth: 2 },
              markerEnd: { type: MarkerType.ArrowClosed, color: '#3B82F6' },
            });
          }

          // Issues summary node
          if (phaseIssues.length > 0) {
            newNodes.push({
              id: `issues-summary-${phase.id}`,
              type: 'summaryNode',
              position: { x: phaseX, y: categoryY },
              data: {
                label: 'Issues',
                icon: Bug,
                count: phaseIssues.length,
                items: phaseIssues.slice(0, 5).map(i => ({
                  id: i.id,
                  title: i.title,
                  status: i.status,
                  severity: i.severity,
                  assignee: users.find(u => u.id === i.assigned_to)?.full_name
                })),
                moreCount: phaseIssues.length > 5 ? phaseIssues.length - 5 : 0,
                statusBreakdown: {
                  open: phaseIssues.filter(i => i.status === 'open').length,
                  inprogress: phaseIssues.filter(i => i.status === 'inprogress').length,
                  resolved: phaseIssues.filter(i => i.status === 'resolved').length,
                  closed: phaseIssues.filter(i => i.status === 'closed').length,
                },
                onClick: () => navigate(`/projects/${projectId}/issues`)
              },
              targetPosition: Position.Top,
            });

            newEdges.push({
              id: `edge-phase-issues-${phase.id}`,
              source: `phase-${phase.id}`,
              target: `issues-summary-${phase.id}`,
              type: 'smoothstep',
              style: { stroke: '#EF4444', strokeWidth: 2 },
              markerEnd: { type: MarkerType.ArrowClosed, color: '#EF4444' },
            });
          }

          // Test Cases summary node
          if (phaseTestcases.length > 0) {
            newNodes.push({
              id: `testcases-summary-${phase.id}`,
              type: 'summaryNode',
              position: { x: phaseX + 250, y: categoryY },
              data: {
                label: 'Test Cases',
                icon: FileCheck,
                count: phaseTestcases.length,
                items: phaseTestcases.slice(0, 5).map(tc => ({
                  id: tc.id,
                  title: tc.title,
                  status: tc.status,
                  executedBy: users.find(u => u.id === tc.executed_by)?.full_name
                })),
                moreCount: phaseTestcases.length > 5 ? phaseTestcases.length - 5 : 0,
                statusBreakdown: {
                  pending: phaseTestcases.filter(tc => tc.status === 'pending').length,
                  pass: phaseTestcases.filter(tc => tc.status === 'pass').length,
                  fail: phaseTestcases.filter(tc => tc.status === 'fail').length,
                },
                onClick: () => navigate(`/projects/${projectId}/testcases`)
              },
              targetPosition: Position.Top,
            });

            newEdges.push({
              id: `edge-phase-testcases-${phase.id}`,
              source: `phase-${phase.id}`,
              target: `testcases-summary-${phase.id}`,
              type: 'smoothstep',
              style: { stroke: '#10B981', strokeWidth: 2 },
              markerEnd: { type: MarkerType.ArrowClosed, color: '#10B981' },
            });
          }
        });
      }

      setNodes(newNodes);
      setEdges(newEdges);
    } catch (error) {
      toast.error('Failed to build mind map');
      console.error(error);
    }
  };

  const onNodeClick = useCallback((event, node) => {
    if (node.data.onClick) {
      node.data.onClick();
    }
  }, []);

  if (loading) {
    return <div className="text-[#94A3B8]">Loading...</div>;
  }

  return (
    <div className="space-y-4 h-full" data-testid="mindmap-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-white">Project Mind Map</h1>
          <p className="text-[#94A3B8] mt-2">Interactive visualization of project structure and progress</p>
        </div>
        <div className="w-80">
          <Select value={selectedProject} onValueChange={setSelectedProject}>
            <SelectTrigger className="bg-[#151921] border-[#2A2F3A] text-white" data-testid="project-select">
              <SelectValue placeholder="Select a project" />
            </SelectTrigger>
            <SelectContent className="bg-[#151921] border-[#2A2F3A]">
              {projects.map((project) => (
                <SelectItem key={project.id} value={project.id} data-testid={`select-${project.id}`}>
                  {project.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="bg-[#0B0E14] border border-[#2A2F3A] rounded-lg" style={{ height: 'calc(100vh - 220px)' }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeClick={onNodeClick}
          nodeTypes={nodeTypes}
          fitView
          className="bg-[#0B0E14]"
          minZoom={0.2}
          maxZoom={1.5}
        >
          <Background color="#2A2F3A" gap={20} size={1} />
          <Controls className="bg-[#151921] border border-[#2A2F3A] [&>button]:bg-[#151921] [&>button]:border-[#2A2F3A] [&>button]:text-white [&>button:hover]:bg-[#20242D]" />
          <MiniMap 
            nodeColor={(node) => {
              const colors = {
                projectNode: '#5E6AD2',
                phaseNode: '#8B5CF6',
                summaryNode: '#3B82F6',
                emptyNode: '#94A3B8'
              };
              return colors[node.type] || '#94A3B8';
            }}
            className="bg-[#151921] border border-[#2A2F3A]"
            maskColor="rgba(11, 14, 20, 0.6)"
          />
        </ReactFlow>
      </div>

      <div className="bg-[#151921] border border-[#2A2F3A] rounded-lg p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-6 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-[#5E6AD2]"></div>
              <span className="text-[#94A3B8]">Project</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-[#8B5CF6]"></div>
              <span className="text-[#94A3B8]">Phase</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-[#3B82F6]"></div>
              <span className="text-[#94A3B8]">Tasks</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-[#EF4444]"></div>
              <span className="text-[#94A3B8]">Issues</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-[#10B981]"></div>
              <span className="text-[#94A3B8]">Test Cases</span>
            </div>
          </div>
          <div className="text-xs text-[#94A3B8]">
            💡 Click on any node to navigate to that section
          </div>
        </div>
      </div>
    </div>
  );
}

// Custom Node Component
function CustomNode({ data }) {
  const Icon = data.icon;
  
  const typeStyles = {
    project: 'bg-[#5E6AD2] border-[#5E6AD2]',
    phase: 'bg-[#8B5CF6] border-[#8B5CF6]',
    task: 'bg-[#3B82F6] border-[#3B82F6]',
    issue: 'bg-[#EF4444] border-[#EF4444]',
    testcase: 'bg-[#10B981] border-[#10B981]',
    count: 'bg-[#94A3B8] border-[#94A3B8]'
  };

  const sizeStyles = {
    project: 'px-6 py-4 text-base',
    phase: 'px-5 py-3 text-sm',
    task: 'px-4 py-2 text-xs',
    issue: 'px-4 py-2 text-xs',
    testcase: 'px-4 py-2 text-xs',
    count: 'px-3 py-2 text-xs'
  };

  const statusColors = {
    todo: '#94A3B8',
    inprogress: '#3B82F6',
    blocked: '#EF4444',
    done: '#10B981',
    open: '#3B82F6',
    resolved: '#10B981',
    closed: '#94A3B8',
    pending: '#94A3B8',
    pass: '#10B981',
    fail: '#EF4444',
  };

  return (
    <div
      className={`${typeStyles[data.type]} ${sizeStyles[data.type]} rounded-lg shadow-lg text-white cursor-pointer hover:scale-105 transition-transform border-2`}
      style={{ minWidth: data.type === 'project' ? '200px' : data.type === 'phase' ? '150px' : '120px' }}
    >
      <div className="flex items-center gap-2">
        {Icon && <Icon size={data.type === 'project' ? 20 : 16} />}
        <div className="flex-1">
          <div className="font-semibold truncate" style={{ maxWidth: '150px' }}>
            {data.label}
          </div>
          {data.subtext && (
            <div className="text-xs opacity-80 truncate">{data.subtext}</div>
          )}
          {data.description && data.type === 'project' && (
            <div className="text-xs opacity-80 truncate mt-1">{data.description}</div>
          )}
          {data.status && (
            <div className="mt-1">
              <span 
                className="text-xs px-2 py-0.5 rounded-full"
                style={{ 
                  backgroundColor: `${statusColors[data.status]}20`,
                  color: statusColors[data.status]
                }}
              >
                {data.status}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const nodeTypes = {
  custom: CustomNode,
};