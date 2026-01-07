import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { API, useAuth } from '@/App';
import { Plus, ChevronRight, MoreVertical, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { toast } from 'sonner';

export default function PhaseDetail() {
  const { projectId, phaseId } = useParams();
  const { user } = useAuth();
  const [project, setProject] = useState(null);
  const [phase, setPhase] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [taskDialogOpen, setTaskDialogOpen] = useState(false);
  const [deleteTaskDialogOpen, setDeleteTaskDialogOpen] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [assignedTo, setAssignedTo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchData();
  }, [projectId, phaseId]);

  const fetchData = async () => {
    try {
      const [projectRes, phasesRes, tasksRes, usersRes] = await Promise.all([
        axios.get(`${API}/projects/${projectId}`),
        axios.get(`${API}/projects/${projectId}/phases`),
        axios.get(`${API}/projects/${projectId}/tasks?phase_id=${phaseId}`),
        axios.get(`${API}/users`),
      ]);
      setProject(projectRes.data);
      const currentPhase = phasesRes.data.find(p => p.id === phaseId);
      setPhase(currentPhase);
      setTasks(tasksRes.data);
      setUsers(usersRes.data);
    } catch (error) {
      toast.error('Failed to fetch phase details');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await axios.post(`${API}/projects/${projectId}/tasks`, {
        title,
        description,
        phase_id: phaseId,
        priority,
        assigned_to: assignedTo || null,
      });
      toast.success('Task created successfully');
      setOpen(false);
      setTitle('');
      setDescription('');
      setPriority('medium');
      setAssignedTo('');
      fetchData();
    } catch (error) {
      toast.error('Failed to create task');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateTaskStatus = async (taskId, newStatus) => {
    try {
      await axios.patch(`${API}/tasks/${taskId}`, { status: newStatus });
      toast.success('Task status updated');
      fetchData();
    } catch (error) {
      toast.error('Failed to update task');
    }
  };

  const openTaskDetail = (task) => {
    setSelectedTask(task);
    setTaskDialogOpen(true);
  };

  const handleDeleteTask = async () => {
    if (!taskToDelete) return;
    try {
      await axios.delete(`${API}/tasks/${taskToDelete.id}`);
      toast.success('Task deleted successfully');
      setDeleteTaskDialogOpen(false);
      setTaskToDelete(null);
      fetchData();
    } catch (error) {
      toast.error('Failed to delete task');
    }
  };

  if (loading) {
    return <div className="text-[#94A3B8]">Loading...</div>;
  }

  const columns = [
    { id: 'todo', label: 'To Do', color: '#94A3B8' },
    { id: 'inprogress', label: 'In Progress', color: '#3B82F6' },
    { id: 'blocked', label: 'Blocked', color: '#EF4444' },
    { id: 'done', label: 'Done', color: '#10B981' },
  ];

  const priorityColors = {
    low: '#94A3B8',
    medium: '#F59E0B',
    high: '#EF4444',
  };

  return (
    <div className="space-y-6 animate-fade-in" data-testid="phase-detail-page">
      <div className="flex items-center gap-2 text-sm text-[#94A3B8]">
        <Link to="/projects" className="hover:text-white" data-testid="breadcrumb-projects">Projects</Link>
        <ChevronRight size={16} />
        <Link to={`/projects/${projectId}`} className="hover:text-white" data-testid="breadcrumb-project">{project?.name}</Link>
        <ChevronRight size={16} />
        <span className="text-white">{phase?.name}</span>
      </div>

      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-4xl font-bold text-white">{phase?.name}</h1>
          {phase?.version && (
            <p className="text-[#94A3B8] mt-2">Version: {phase.version}</p>
          )}
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-[#5E6AD2] hover:bg-[#4F5AC0] text-white" data-testid="create-task-button">
              <Plus size={16} className="mr-2" />
              New Task
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[#151921] border-[#2A2F3A]" data-testid="create-task-dialog">
            <DialogHeader>
              <DialogTitle className="text-white">Create New Task</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateTask} className="space-y-4">
              <div>
                <Label htmlFor="title" className="text-[#F8FAFC]">Title</Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="bg-[#0B0E14] border-[#2A2F3A] text-white mt-1"
                  required
                  data-testid="task-title-input"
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
                  data-testid="task-description-input"
                />
              </div>
              <div>
                <Label htmlFor="priority" className="text-[#F8FAFC]">Priority</Label>
                <Select value={priority} onValueChange={setPriority}>
                  <SelectTrigger className="bg-[#0B0E14] border-[#2A2F3A] text-white mt-1" data-testid="task-priority-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#151921] border-[#2A2F3A]">
                    <SelectItem value="low" data-testid="priority-low">Low</SelectItem>
                    <SelectItem value="medium" data-testid="priority-medium">Medium</SelectItem>
                    <SelectItem value="high" data-testid="priority-high">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="assignedTo" className="text-[#F8FAFC]">Assign To</Label>
                <Select value={assignedTo} onValueChange={setAssignedTo}>
                  <SelectTrigger className="bg-[#0B0E14] border-[#2A2F3A] text-white mt-1" data-testid="task-assign-select">
                    <SelectValue placeholder="Select user" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#151921] border-[#2A2F3A]">
                    {users.map((u) => (
                      <SelectItem key={u.id} value={u.id} data-testid={`assign-user-${u.id}`}>
                        {u.full_name} ({u.role})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                type="submit"
                className="w-full bg-[#5E6AD2] hover:bg-[#4F5AC0] text-white"
                disabled={submitting}
                data-testid="submit-task-button"
              >
                {submitting ? 'Creating...' : 'Create Task'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="kanban-container" data-testid="kanban-board">
        {columns.map((column) => {
          const columnTasks = tasks.filter(t => t.status === column.id);
          return (
            <div key={column.id} className="kanban-column" data-testid={`kanban-column-${column.id}`}>
              <div className="bg-[#151921] border border-[#2A2F3A] rounded-lg p-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-white flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: column.color }}></span>
                    {column.label}
                  </h3>
                  <span className="text-xs text-[#94A3B8] bg-[#20242D] px-2 py-1 rounded-full">
                    {columnTasks.length}
                  </span>
                </div>
                <div className="space-y-3">
                  {columnTasks.map((task) => {
                    const assignee = users.find(u => u.id === task.assigned_to);
                    return (
                      <div
                        key={task.id}
                        className="task-card bg-[#0B0E14] border border-[#2A2F3A] rounded-lg p-4"
                        onClick={() => openTaskDetail(task)}
                        data-testid={`task-card-${task.id}`}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <h4 className="text-white font-medium text-sm">{task.title}</h4>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                              <button className="p-1 hover:bg-[#20242D] rounded" data-testid={`task-menu-${task.id}`}>
                                <MoreVertical size={14} className="text-[#94A3B8]" />
                              </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent className="bg-[#151921] border-[#2A2F3A]">
                              {columns.filter(c => c.id !== task.status).map(c => (
                                <DropdownMenuItem
                                  key={c.id}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleUpdateTaskStatus(task.id, c.id);
                                  }}
                                  className="text-[#94A3B8] hover:text-white hover:bg-[#20242D] cursor-pointer"
                                  data-testid={`move-to-${c.id}`}
                                >
                                  Move to {c.label}
                                </DropdownMenuItem>
                              ))}
                              {user?.role === 'manager' && (
                                <>
                                  <DropdownMenuSeparator className="bg-[#2A2F3A]" />
                                  <DropdownMenuItem
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setTaskToDelete(task);
                                      setDeleteTaskDialogOpen(true);
                                    }}
                                    className="text-[#EF4444] hover:text-[#EF4444] hover:bg-[#EF4444]/20 cursor-pointer"
                                    data-testid={`delete-task-${task.id}`}
                                  >
                                    <Trash2 size={14} className="mr-2" />
                                    Delete Task
                                  </DropdownMenuItem>
                                </>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                        {task.description && (
                          <p className="text-[#94A3B8] text-xs mb-3 line-clamp-2">{task.description}</p>
                        )}
                        <div className="flex items-center justify-between">
                          <span
                            className="status-badge px-2 py-1 rounded text-xs"
                            style={{
                              backgroundColor: `${priorityColors[task.priority]}20`,
                              color: priorityColors[task.priority],
                            }}
                          >
                            {task.priority}
                          </span>
                          {assignee && (
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded-full bg-[#5E6AD2] flex items-center justify-center text-white text-xs">
                                {assignee.full_name.charAt(0).toUpperCase()}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {selectedTask && (
        <Dialog open={taskDialogOpen} onOpenChange={setTaskDialogOpen}>
          <DialogContent className="bg-[#151921] border-[#2A2F3A] max-w-2xl" data-testid="task-detail-dialog">
            <DialogHeader>
              <DialogTitle className="text-white text-2xl">{selectedTask.title}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label className="text-[#94A3B8]">Description</Label>
                <p className="text-white mt-1">{selectedTask.description || 'No description'}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-[#94A3B8]">Status</Label>
                  <p className="text-white mt-1 capitalize">{selectedTask.status.replace('inprogress', 'In Progress')}</p>
                </div>
                <div>
                  <Label className="text-[#94A3B8]">Priority</Label>
                  <p className="text-white mt-1 capitalize">{selectedTask.priority}</p>
                </div>
              </div>
              {selectedTask.assigned_to && (
                <div>
                  <Label className="text-[#94A3B8]">Assigned To</Label>
                  <p className="text-white mt-1">
                    {users.find(u => u.id === selectedTask.assigned_to)?.full_name}
                  </p>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}

      <AlertDialog open={deleteTaskDialogOpen} onOpenChange={setDeleteTaskDialogOpen}>
        <AlertDialogContent className="bg-[#151921] border-[#2A2F3A]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white">Delete Task</AlertDialogTitle>
            <AlertDialogDescription className="text-[#94A3B8]">
              Are you sure you want to delete "{taskToDelete?.title}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-[#20242D] border-[#2A2F3A] text-white hover:bg-[#2A2F3A]">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-[#EF4444] hover:bg-[#DC2626] text-white"
              onClick={handleDeleteTask}
              data-testid="confirm-delete-task"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}