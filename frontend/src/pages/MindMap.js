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
  }, [selectedProject, buildMindMap]);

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

  const buildMindMap = useCallback(async (projectId) => {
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
  }, [navigate, setNodes, setEdges]);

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

// Custom Node Components
function ProjectNode({ data }) {
  return (
    <div
      className="bg-gradient-to-br from-[#5E6AD2] to-[#4F5AC0] rounded-xl shadow-2xl border-2 border-[#5E6AD2] cursor-pointer hover:scale-105 transition-all duration-200 min-w-[320px]"
      style={{ boxShadow: '0 0 30px rgba(94, 106, 210, 0.3)' }}
    >
      <div className="p-6">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-12 h-12 rounded-lg bg-white/20 flex items-center justify-center">
            <FolderKanban size={24} className="text-white" />
          </div>
          <div className="flex-1">
            <div className="text-white font-bold text-lg">{data.label}</div>
            {data.description && (
              <div className="text-white/70 text-xs mt-1 line-clamp-1">{data.description}</div>
            )}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 mt-4">
          <div className="bg-white/10 rounded-lg p-2">
            <div className="text-white/60 text-xs">Phases</div>
            <div className="text-white font-semibold">{data.stats.phases}</div>
          </div>
          <div className="bg-white/10 rounded-lg p-2">
            <div className="text-white/60 text-xs">Tasks</div>
            <div className="text-white font-semibold">{data.stats.tasks}</div>
          </div>
          <div className="bg-white/10 rounded-lg p-2">
            <div className="text-white/60 text-xs">Issues</div>
            <div className="text-white font-semibold">{data.stats.issues}</div>
          </div>
          <div className="bg-white/10 rounded-lg p-2">
            <div className="text-white/60 text-xs">Tests</div>
            <div className="text-white font-semibold">{data.stats.tests}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PhaseNode({ data }) {
  const typeColors = {
    initial: '#3B82F6',
    development: '#F59E0B',
    staging: '#8B5CF6',
    production: '#10B981',
  };

  return (
    <div
      className="bg-[#151921] rounded-lg shadow-xl border-2 cursor-pointer hover:scale-105 transition-all duration-200 min-w-[280px]"
      style={{ 
        borderColor: typeColors[data.type] || '#8B5CF6',
        boxShadow: `0 0 20px ${typeColors[data.type]}40`
      }}
    >
      <div className="p-5">
        <div className="flex items-center gap-2 mb-3">
          <div 
            className="w-10 h-10 rounded-lg flex items-center justify-center"
            style={{ backgroundColor: `${typeColors[data.type]}30` }}
          >
            <GitBranch size={20} style={{ color: typeColors[data.type] }} />
          </div>
          <div className="flex-1">
            <div className="text-white font-semibold">{data.label}</div>
            <div className="flex items-center gap-2 mt-1">
              {data.version && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-[#20242D] text-[#94A3B8]">{data.version}</span>
              )}
              <span 
                className="text-xs px-2 py-0.5 rounded-full capitalize"
                style={{ 
                  backgroundColor: `${typeColors[data.type]}20`,
                  color: typeColors[data.type]
                }}
              >
                {data.type}
              </span>
            </div>
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#94A3B8]">Tasks</span>
            <span className="text-white font-medium">{data.stats.tasks}</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#94A3B8]">Open Issues</span>
            <span className="text-[#EF4444] font-medium">{data.stats.issues}</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#94A3B8]">Tests</span>
            <span className="text-white font-medium">{data.stats.tests}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function SummaryNode({ data }) {
  const Icon = data.icon;
  const iconColors = {
    Tasks: '#3B82F6',
    Issues: '#EF4444',
    'Test Cases': '#10B981'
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
      className="bg-[#151921] rounded-lg shadow-xl border-2 border-[#2A2F3A] cursor-pointer hover:border-[#3E4552] transition-all duration-200 min-w-[260px] max-w-[260px]"
    >
      <div className="p-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div 
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: `${iconColors[data.label]}20` }}
            >
              <Icon size={16} style={{ color: iconColors[data.label] }} />
            </div>
            <div>
              <div className="text-white font-medium text-sm">{data.label}</div>
              <div className="text-[#94A3B8] text-xs">{data.count} total</div>
            </div>
          </div>
        </div>

        {/* Status Breakdown */}
        <div className="space-y-1.5 mb-3">
          {Object.entries(data.statusBreakdown).map(([status, count]) => (
            count > 0 && (
              <div key={status} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5">
                  <div 
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: statusColors[status] }}
                  ></div>
                  <span className="text-[#94A3B8] capitalize">{status.replace('inprogress', 'in progress')}</span>
                </div>
                <span className="text-white font-medium">{count}</span>
              </div>
            )
          ))}
        </div>

        {/* Items List */}
        <div className="border-t border-[#2A2F3A] pt-3 space-y-2">
          {data.items.slice(0, 3).map((item, index) => (
            <div key={item.id} className="text-xs">
              <div className="text-white truncate font-medium" title={item.title}>
                {item.title}
              </div>
              <div className="flex items-center gap-2 mt-1">
                {item.status && (
                  <span 
                    className="px-1.5 py-0.5 rounded text-xs"
                    style={{ 
                      backgroundColor: `${statusColors[item.status]}20`,
                      color: statusColors[item.status]
                    }}
                  >
                    {item.status}
                  </span>
                )}
                {item.priority && (
                  <span className="text-[#94A3B8]">{item.priority}</span>
                )}
                {item.severity && (
                  <span className="text-[#94A3B8]">{item.severity}</span>
                )}
                {item.assignee && (
                  <span className="text-[#94A3B8] truncate" title={item.assignee}>
                    👤 {item.assignee}
                  </span>
                )}
                {item.executedBy && (
                  <span className="text-[#94A3B8] truncate" title={item.executedBy}>
                    ✓ {item.executedBy}
                  </span>
                )}
              </div>
            </div>
          ))}
          {data.moreCount > 0 && (
            <div className="text-center text-[#5E6AD2] text-xs font-medium pt-1">
              +{data.moreCount} more
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function EmptyNode({ data }) {
  return (
    <div className="bg-[#151921] rounded-lg shadow-xl border-2 border-dashed border-[#2A2F3A] cursor-pointer hover:border-[#5E6AD2] transition-all duration-200 p-8 min-w-[400px]">
      <div className="text-center">
        <AlertCircle size={48} className="text-[#94A3B8] mx-auto mb-4" />
        <p className="text-[#94A3B8] text-sm">{data.message}</p>
        <button className="mt-4 px-4 py-2 bg-[#5E6AD2] text-white rounded-lg text-sm hover:bg-[#4F5AC0] transition-colors">
          Create Phase
        </button>
      </div>
    </div>
  );
}

const nodeTypes = {
  projectNode: ProjectNode,
  phaseNode: PhaseNode,
  summaryNode: SummaryNode,
  emptyNode: EmptyNode,
};