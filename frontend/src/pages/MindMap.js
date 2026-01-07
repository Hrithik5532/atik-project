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
      const [projectRes, phasesRes, tasksRes, issuesRes, testcasesRes] = await Promise.all([
        axios.get(`${API}/projects/${projectId}`),
        axios.get(`${API}/projects/${projectId}/phases`),
        axios.get(`${API}/projects/${projectId}/tasks`),
        axios.get(`${API}/projects/${projectId}/issues`),
        axios.get(`${API}/projects/${projectId}/testcases`),
      ]);

      const project = projectRes.data;
      const phases = phasesRes.data;
      const tasks = tasksRes.data;
      const issues = issuesRes.data;
      const testcases = testcasesRes.data;

      const newNodes = [];
      const newEdges = [];

      // Root project node
      newNodes.push({
        id: `project-${project.id}`,
        type: 'custom',
        position: { x: 400, y: 50 },
        data: { 
          label: project.name,
          type: 'project',
          icon: FolderKanban,
          description: project.description,
          onClick: () => navigate(`/projects/${project.id}`)
        },
      });

      // Position phases in a horizontal layout
      phases.forEach((phase, phaseIndex) => {
        const phaseX = 200 + (phaseIndex * 350);
        const phaseY = 250;

        newNodes.push({
          id: `phase-${phase.id}`,
          type: 'custom',
          position: { x: phaseX, y: phaseY },
          data: {
            label: phase.name,
            type: 'phase',
            icon: GitBranch,
            subtext: phase.version || phase.type,
            onClick: () => navigate(`/projects/${projectId}/phases/${phase.id}`)
          },
        });

        // Connect project to phase
        newEdges.push({
          id: `edge-project-phase-${phase.id}`,
          source: `project-${project.id}`,
          target: `phase-${phase.id}`,
          type: 'smoothstep',
          animated: true,
          style: { stroke: '#5E6AD2' },
          markerEnd: { type: MarkerType.ArrowClosed, color: '#5E6AD2' },
        });

        // Get items for this phase
        const phaseTasks = tasks.filter(t => t.phase_id === phase.id);
        const phaseIssues = issues.filter(i => i.phase_id === phase.id);
        const phaseTestcases = testcases.filter(tc => tc.phase_id === phase.id);

        let itemY = phaseY + 200;

        // Add tasks (max 3 visible)
        phaseTasks.slice(0, 3).forEach((task, taskIndex) => {
          const taskId = `task-${task.id}`;
          const taskX = phaseX - 100 + (taskIndex * 80);

          newNodes.push({
            id: taskId,
            type: 'custom',
            position: { x: taskX, y: itemY },
            data: {
              label: task.title,
              type: 'task',
              icon: CheckSquare,
              status: task.status,
              priority: task.priority,
              onClick: () => navigate(`/projects/${projectId}/phases/${phase.id}`)
            },
          });

          newEdges.push({
            id: `edge-phase-task-${task.id}`,
            source: `phase-${phase.id}`,
            target: taskId,
            type: 'smoothstep',
            style: { stroke: '#3B82F6' },
            markerEnd: { type: MarkerType.ArrowClosed, color: '#3B82F6' },
          });
        });

        // Show count if more tasks
        if (phaseTasks.length > 3) {
          newNodes.push({
            id: `tasks-more-${phase.id}`,
            type: 'custom',
            position: { x: phaseX + 160, y: itemY },
            data: {
              label: `+${phaseTasks.length - 3} more`,
              type: 'count',
              icon: CheckSquare,
              onClick: () => navigate(`/projects/${projectId}/phases/${phase.id}`)
            },
          });
        }

        itemY += 150;

        // Add issues (max 3 visible)
        phaseIssues.slice(0, 3).forEach((issue, issueIndex) => {
          const issueId = `issue-${issue.id}`;
          const issueX = phaseX - 100 + (issueIndex * 80);

          newNodes.push({
            id: issueId,
            type: 'custom',
            position: { x: issueX, y: itemY },
            data: {
              label: issue.title,
              type: 'issue',
              icon: Bug,
              status: issue.status,
              severity: issue.severity,
              onClick: () => navigate(`/projects/${projectId}/issues`)
            },
          });

          newEdges.push({
            id: `edge-phase-issue-${issue.id}`,
            source: `phase-${phase.id}`,
            target: issueId,
            type: 'smoothstep',
            style: { stroke: '#EF4444' },
            markerEnd: { type: MarkerType.ArrowClosed, color: '#EF4444' },
          });
        });

        if (phaseIssues.length > 3) {
          newNodes.push({
            id: `issues-more-${phase.id}`,
            type: 'custom',
            position: { x: phaseX + 160, y: itemY },
            data: {
              label: `+${phaseIssues.length - 3} more`,
              type: 'count',
              icon: Bug,
              onClick: () => navigate(`/projects/${projectId}/issues`)
            },
          });
        }

        itemY += 150;

        // Add test cases (max 3 visible)
        phaseTestcases.slice(0, 3).forEach((testcase, tcIndex) => {
          const tcId = `testcase-${testcase.id}`;
          const tcX = phaseX - 100 + (tcIndex * 80);

          newNodes.push({
            id: tcId,
            type: 'custom',
            position: { x: tcX, y: itemY },
            data: {
              label: testcase.title,
              type: 'testcase',
              icon: FileCheck,
              status: testcase.status,
              onClick: () => navigate(`/projects/${projectId}/testcases`)
            },
          });

          newEdges.push({
            id: `edge-phase-testcase-${testcase.id}`,
            source: `phase-${phase.id}`,
            target: tcId,
            type: 'smoothstep',
            style: { stroke: '#10B981' },
            markerEnd: { type: MarkerType.ArrowClosed, color: '#10B981' },
          });
        });

        if (phaseTestcases.length > 3) {
          newNodes.push({
            id: `testcases-more-${phase.id}`,
            type: 'custom',
            position: { x: phaseX + 160, y: itemY },
            data: {
              label: `+${phaseTestcases.length - 3} more`,
              type: 'count',
              icon: FileCheck,
              onClick: () => navigate(`/projects/${projectId}/testcases`)
            },
          });
        }
      });

      setNodes(newNodes);
      setEdges(newEdges);
    } catch (error) {
      toast.error('Failed to build mind map');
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
    <div className="space-y-6 h-full" data-testid="mindmap-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-white">Project Mind Map</h1>
          <p className="text-[#94A3B8] mt-2">Interactive visualization of project structure</p>
        </div>
        <div className="w-64">
          <Select value={selectedProject} onValueChange={setSelectedProject}>
            <SelectTrigger className="bg-[#151921] border-[#2A2F3A] text-white" data-testid="project-select">
              <SelectValue />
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

      <div className="bg-[#151921] border border-[#2A2F3A] rounded-lg" style={{ height: 'calc(100vh - 200px)' }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeClick={onNodeClick}
          nodeTypes={nodeTypes}
          fitView
          className="bg-[#0B0E14]"
        >
          <Background color="#2A2F3A" gap={16} />
          <Controls className="bg-[#151921] border border-[#2A2F3A]" />
          <MiniMap 
            nodeColor={(node) => {
              const colors = {
                project: '#5E6AD2',
                phase: '#8B5CF6',
                task: '#3B82F6',
                issue: '#EF4444',
                testcase: '#10B981',
                count: '#94A3B8'
              };
              return colors[node.data.type] || '#94A3B8';
            }}
            className="bg-[#151921] border border-[#2A2F3A]"
          />
        </ReactFlow>
      </div>

      <div className="flex items-center gap-6 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-[#5E6AD2]"></div>
          <span className="text-[#94A3B8]">Project</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-[#8B5CF6]"></div>
          <span className="text-[#94A3B8]">Phase</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-[#3B82F6]"></div>
          <span className="text-[#94A3B8]">Task</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-[#EF4444]"></div>
          <span className="text-[#94A3B8]">Issue</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-[#10B981]"></div>
          <span className="text-[#94A3B8]">Test Case</span>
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