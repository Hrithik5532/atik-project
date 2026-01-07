import { BookOpen, Users, FolderKanban, Bug, FileCheck, Settings, UserCircle } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default function Guide() {
  return (
    <div className="space-y-6 animate-fade-in max-w-6xl" data-testid="guide-page">
      <div>
        <h1 className="text-4xl font-bold text-white mb-2">User Guide</h1>
        <p className="text-[#94A3B8]">Complete guide to using ProjectTrack</p>
      </div>

      <Tabs defaultValue="getting-started" className="w-full">
        <TabsList className="bg-[#151921] border border-[#2A2F3A] p-1">
          <TabsTrigger value="getting-started" data-testid="tab-getting-started">Getting Started</TabsTrigger>
          <TabsTrigger value="manager" data-testid="tab-manager">Manager</TabsTrigger>
          <TabsTrigger value="developer" data-testid="tab-developer">Developer</TabsTrigger>
          <TabsTrigger value="tester" data-testid="tab-tester">Tester</TabsTrigger>
        </TabsList>

        {/* Getting Started Tab */}
        <TabsContent value="getting-started" className="space-y-8 mt-6">
          <Section title="1. Registration" icon={UserCircle}>
            <p className="text-[#94A3B8] mb-4">
              To create an account, you'll need a signup code from your administrator.
            </p>
            <img src="/guide-images/02-register.png" alt="Registration page" className="w-full rounded-lg border border-[#2A2F3A] mb-4" />
            <Steps steps={[
              'Navigate to the registration page',
              'Enter your full name and email address',
              'Create a strong password',
              'Enter the signup code provided by your admin (e.g., #$OAB@#Join*%)',
              'Select your role: Manager, Developer, or Tester',
              'Click "Sign Up" to create your account'
            ]} />
            <InfoBox type="warning">
              Contact your administrator if you don't have a signup code. Registration is invite-only.
            </InfoBox>
          </Section>

          <Section title="2. Login" icon={UserCircle}>
            <p className="text-[#94A3B8] mb-4">
              Once registered, you can log in with your credentials.
            </p>
            <img src="/guide-images/01-login.png" alt="Login page" className="w-full rounded-lg border border-[#2A2F3A] mb-4" />
            <Steps steps={[
              'Enter your email address',
              'Enter your password',
              'Click "Sign In" to access your dashboard'
            ]} />
          </Section>

          <Section title="3. Dashboard Overview" icon={FolderKanban}>
            <p className="text-[#94A3B8] mb-4">
              The dashboard provides a quick overview of your projects and assignments.
            </p>
            <img src="/guide-images/03-dashboard.png" alt="Dashboard" className="w-full rounded-lg border border-[#2A2F3A] mb-4" />
            <FeatureList features={[
              { title: 'Total Projects', desc: 'See how many projects are active' },
              { title: 'My Tasks', desc: 'View tasks assigned to you' },
              { title: 'My Issues', desc: 'Track issues you need to resolve' },
              { title: 'Open Issues', desc: 'See all unresolved issues across projects' },
              { title: 'Recent Projects', desc: 'Quick access to your latest projects' }
            ]} />
          </Section>

          <Section title="4. Navigation" icon={Settings}>
            <p className="text-[#94A3B8] mb-4">
              Use the sidebar to navigate between different sections:
            </p>
            <FeatureList features={[
              { title: 'Dashboard', desc: 'Overview of all your work' },
              { title: 'Projects', desc: 'Manage projects and phases' },
              { title: 'Team', desc: 'View team workload and assignments' },
              { title: 'Notifications', desc: 'Stay updated on assignments and changes (bell icon in header)' },
              { title: 'User Menu', desc: 'Access your profile and logout (top right)' }
            ]} />
          </Section>
        </TabsContent>

        {/* Manager Tab */}
        <TabsContent value="manager" className="space-y-8 mt-6">
          <div className="bg-[#5E6AD2]/10 border border-[#5E6AD2]/30 rounded-lg p-4 mb-6">
            <p className="text-white font-medium">Manager Role: Full administrative access to create, manage, and delete projects, phases, tasks, and users.</p>
          </div>

          <Section title="1. Creating Projects" icon={FolderKanban}>
            <img src="/guide-images/04-projects.png" alt="Projects page" className="w-full rounded-lg border border-[#2A2F3A] mb-4" />
            <Steps steps={[
              'Navigate to "Projects" from the sidebar',
              'Click "New Project" button',
              'Enter project name and description',
              'Click "Create Project"'
            ]} />
            <img src="/guide-images/05-create-project.png" alt="Create project dialog" className="w-full rounded-lg border border-[#2A2F3A] mt-4" />
          </Section>

          <Section title="2. Managing Phases" icon={Settings}>
            <img src="/guide-images/06-project-detail.png" alt="Project detail" className="w-full rounded-lg border border-[#2A2F3A] mb-4" />
            <p className="text-[#94A3B8] mb-4">
              Phases represent different stages of your project lifecycle.
            </p>
            <Steps steps={[
              'Click on a project to view details',
              'Click "New Phase" button',
              'Enter phase name and version (e.g., V1.0)',
              'Select phase type: Initial, Development, Staging, or Production',
              'Click "Create Phase"'
            ]} />
            <InfoBox type="info">
              Phase types help organize your workflow. Use "Initial" for planning, "Development" for active work, "Staging" for QA, and "Production" for live releases.
            </InfoBox>
          </Section>

          <Section title="3. Assigning Team Members" icon={Users}>
            <p className="text-[#94A3B8] mb-4">
              When creating tasks or issues, you can assign them to specific team members.
            </p>
            <Steps steps={[
              'Create a task or issue',
              'In the "Assign To" dropdown, select a team member',
              'The assigned person will receive a notification',
              'View all assignments in the Team Dashboard'
            ]} />
          </Section>

          <Section title="4. Deleting Items" icon={Settings}>
            <p className="text-[#94A3B8] mb-4">
              As a manager, you have the ability to delete projects, phases, tasks, and users.
            </p>
            <InfoBox type="warning">
              Deleting is permanent and cannot be undone. Projects will cascade delete all phases, tasks, issues, and test cases within them.
            </InfoBox>
            <Steps steps={[
              'Locate the red trash icon on any item card',
              'Click the trash icon',
              'Confirm the deletion in the dialog',
              'The item and related data will be permanently removed'
            ]} />
            <FeatureList features={[
              { title: 'Delete Projects', desc: 'Removes project + all phases, tasks, issues, test cases' },
              { title: 'Delete Phases', desc: 'Removes phase + all tasks, issues, test cases within it' },
              { title: 'Delete Tasks', desc: 'Available in task dropdown menu (3-dot icon)' },
              { title: 'Delete Users', desc: 'Removes user and unassigns their work (cannot delete yourself)' }
            ]} />
          </Section>

          <Section title="5. Team Dashboard" icon={Users}>
            <img src="/guide-images/11-team-dashboard.png" alt="Team dashboard" className="w-full rounded-lg border border-[#2A2F3A] mb-4" />
            <p className="text-[#94A3B8] mb-4">
              Monitor team workload and capacity across all projects.
            </p>
            <FeatureList features={[
              { title: 'View All Team Members', desc: 'See everyone registered in the system' },
              { title: 'Task Count', desc: 'Number of tasks assigned to each person' },
              { title: 'Issue Count', desc: 'Number of issues assigned to each person' },
              { title: 'Total Workload', desc: 'Combined tasks and issues per person' },
              { title: 'Filter by Project', desc: 'View workload for specific projects' }
            ]} />
          </Section>
        </TabsContent>

        {/* Developer Tab */}
        <TabsContent value="developer" className="space-y-8 mt-6">
          <div className="bg-[#3B82F6]/10 border border-[#3B82F6]/30 rounded-lg p-4 mb-6">
            <p className="text-white font-medium">Developer Role: Create and manage tasks, report issues, and update task statuses.</p>
          </div>

          <Section title="1. Working with Tasks" icon={FileCheck}>
            <img src="/guide-images/07-kanban-board.png" alt="Kanban board" className="w-full rounded-lg border border-[#2A2F3A] mb-4" />
            <p className="text-[#94A3B8] mb-4">
              Tasks are displayed on a Kanban board with 4 columns: To Do, In Progress, Blocked, and Done.
            </p>
            <Steps steps={[
              'Navigate to a project and select a phase',
              'View tasks organized by status',
              'Click on a task to view details',
              'Use the 3-dot menu to move tasks between columns',
              'Update task status as you work'
            ]} />
          </Section>

          <Section title="2. Creating Tasks" icon={FolderKanban}>
            <img src="/guide-images/08-create-task.png" alt="Create task" className="w-full rounded-lg border border-[#2A2F3A] mb-4" />
            <Steps steps={[
              'In a phase view, click "New Task"',
              'Enter task title and description',
              'Select priority: Low, Medium, or High',
              'Optionally assign to a team member',
              'Click "Create Task"'
            ]} />
            <InfoBox type="info">
              Tasks start in "To Do" status. Move them through the workflow as you progress.
            </InfoBox>
          </Section>

          <Section title="3. Reporting Issues" icon={Bug}>
            <img src="/guide-images/09-issues.png" alt="Issues page" className="w-full rounded-lg border border-[#2A2F3A] mb-4" />
            <p className="text-[#94A3B8] mb-4">
              Report bugs and issues you encounter during development.
            </p>
            <Steps steps={[
              'Navigate to a project and click "View Issues"',
              'Click "Report Issue"',
              'Enter issue title and detailed description',
              'Select severity: Low, Medium, High, or Critical',
              'Choose the phase where the issue occurs',
              'Optionally assign to a developer',
              'Click "Report Issue"'
            ]} />
          </Section>

          <Section title="4. Resolving Issues" icon={Bug}>
            <p className="text-[#94A3B8] mb-4">
              When assigned an issue, follow these steps:
            </p>
            <Steps steps={[
              'Find your assigned issues in the Issues page',
              'Click "Start" to mark as "In Progress"',
              'Work on fixing the issue',
              'Click "Resolve" when fixed',
              'Wait for tester to validate and close'
            ]} />
            <InfoBox type="info">
              Issues go through workflow: Open → In Progress → Resolved → Closed
            </InfoBox>
          </Section>
        </TabsContent>

        {/* Tester Tab */}
        <TabsContent value="tester" className="space-y-8 mt-6">
          <div className="bg-[#10B981]/10 border border-[#10B981]/30 rounded-lg p-4 mb-6">
            <p className="text-white font-medium">Tester Role: Create and execute test cases, report bugs, and validate fixes.</p>
          </div>

          <Section title="1. Creating Test Cases" icon={FileCheck}>
            <img src="/guide-images/10-testcases.png" alt="Test cases" className="w-full rounded-lg border border-[#2A2F3A] mb-4" />
            <Steps steps={[
              'Navigate to a project and click "View Test Cases"',
              'Click "New Test Case"',
              'Enter test case title',
              'Write detailed steps to execute',
              'Describe the expected result',
              'Select the phase to test',
              'Click "Create Test Case"'
            ]} />
          </Section>

          <Section title="2. Executing Test Cases" icon={FileCheck}>
            <p className="text-[#94A3B8] mb-4">
              Execute test cases to verify functionality works as expected.
            </p>
            <Steps steps={[
              'Find a test case to execute',
              'Click "Execute" button',
              'Follow the test steps',
              'Enter the actual result you observed',
              'Select status: Pass or Fail',
              'Click "Save Results"'
            ]} />
            <InfoBox type="warning">
              If a test fails, create an issue and link it to the test case for tracking.
            </InfoBox>
          </Section>

          <Section title="3. Creating Issues from Tests" icon={Bug}>
            <p className="text-[#94A3B8] mb-4">
              When a test fails, report it as an issue.
            </p>
            <Steps steps={[
              'Mark the test case as "Fail"',
              'Navigate to Issues page',
              'Click "Report Issue"',
              'Reference the failed test case in the description',
              'Include steps to reproduce',
              'Assign to a developer',
              'Set appropriate severity'
            ]} />
          </Section>

          <Section title="4. Validating Fixes" icon={Bug}>
            <p className="text-[#94A3B8] mb-4">
              When a developer resolves an issue, validate the fix.
            </p>
            <Steps steps={[
              'Check for issues with "Resolved" status',
              'Re-run the related test case',
              'If the issue is fixed, click "Close" on the issue',
              'If still broken, add a comment and move back to "In Progress"'
            ]} />
            <InfoBox type="success">
              You'll receive notifications when issues are fixed and need validation.
            </InfoBox>
          </Section>
        </TabsContent>
      </Tabs>

      {/* Common Features Section */}
      <div className="bg-[#151921] border border-[#2A2F3A] rounded-lg p-6 mt-8">
        <h2 className="text-2xl font-semibold text-white mb-4">Common Features (All Roles)</h2>
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-medium text-white mb-2 flex items-center gap-2">
              <BookOpen size={20} className="text-[#5E6AD2]" />
              Notifications
            </h3>
            <img src="/guide-images/12-notifications.png" alt="Notifications" className="w-full rounded-lg border border-[#2A2F3A] mb-2" />
            <p className="text-[#94A3B8] text-sm">
              Click the bell icon in the header to view notifications. You'll be notified when:
            </p>
            <ul className="list-disc list-inside text-[#94A3B8] text-sm mt-2 space-y-1">
              <li>Tasks or issues are assigned to you</li>
              <li>Issues are fixed and need validation</li>
              <li>Tasks you created are updated</li>
            </ul>
          </div>

          <div>
            <h3 className="text-lg font-medium text-white mb-2">Search and Filters</h3>
            <p className="text-[#94A3B8] text-sm">
              Use the filter dropdown on the Team Dashboard to view workload by specific project.
            </p>
          </div>

          <div>
            <h3 className="text-lg font-medium text-white mb-2">Status Badges</h3>
            <p className="text-[#94A3B8] text-sm mb-2">Color-coded badges help you quickly identify status:</p>
            <div className="flex flex-wrap gap-2">
              <span className="px-3 py-1 rounded-full text-xs bg-[#94A3B8]/20 text-[#94A3B8]">To Do / Pending</span>
              <span className="px-3 py-1 rounded-full text-xs bg-[#3B82F6]/20 text-[#3B82F6]">In Progress</span>
              <span className="px-3 py-1 rounded-full text-xs bg-[#EF4444]/20 text-[#EF4444]">Blocked / Fail</span>
              <span className="px-3 py-1 rounded-full text-xs bg-[#10B981]/20 text-[#10B981]">Done / Pass</span>
              <span className="px-3 py-1 rounded-full text-xs bg-[#F59E0B]/20 text-[#F59E0B]">Medium Priority</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tips Section */}
      <div className="bg-[#151921] border border-[#2A2F3A] rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-white mb-4">Pro Tips</h2>
        <div className="space-y-3 text-[#94A3B8]">
          <div className="flex items-start gap-3">
            <div className="w-6 h-6 rounded-full bg-[#5E6AD2] flex items-center justify-center text-white text-sm font-bold flex-shrink-0">1</div>
            <p>Use descriptive names for projects and phases to keep everyone aligned</p>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-6 h-6 rounded-full bg-[#5E6AD2] flex items-center justify-center text-white text-sm font-bold flex-shrink-0">2</div>
            <p>Set appropriate priority levels to help team members focus on critical work</p>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-6 h-6 rounded-full bg-[#5E6AD2] flex items-center justify-center text-white text-sm font-bold flex-shrink-0">3</div>
            <p>Check the Team Dashboard regularly to balance workload across team members</p>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-6 h-6 rounded-full bg-[#5E6AD2] flex items-center justify-center text-white text-sm font-bold flex-shrink-0">4</div>
            <p>Link issues to test cases for better traceability</p>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-6 h-6 rounded-full bg-[#5E6AD2] flex items-center justify-center text-white text-sm font-bold flex-shrink-0">5</div>
            <p>Update task and issue statuses regularly to keep everyone informed</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// Helper Components
function Section({ title, icon: Icon, children }) {
  return (
    <div className="bg-[#151921] border border-[#2A2F3A] rounded-lg p-6">
      <h2 className="text-2xl font-semibold text-white mb-4 flex items-center gap-2">
        {Icon && <Icon size={24} className="text-[#5E6AD2]" />}
        {title}
      </h2>
      {children}
    </div>
  );
}

function Steps({ steps }) {
  return (
    <ol className="space-y-2">
      {steps.map((step, index) => (
        <li key={index} className="flex items-start gap-3 text-[#94A3B8]">
          <span className="flex-shrink-0 w-6 h-6 rounded-full bg-[#5E6AD2] flex items-center justify-center text-white text-sm font-bold">
            {index + 1}
          </span>
          <span>{step}</span>
        </li>
      ))}
    </ol>
  );
}

function FeatureList({ features }) {
  return (
    <div className="space-y-3">
      {features.map((feature, index) => (
        <div key={index} className="flex items-start gap-3">
          <div className="w-2 h-2 rounded-full bg-[#5E6AD2] mt-2 flex-shrink-0"></div>
          <div>
            <p className="text-white font-medium">{feature.title}</p>
            <p className="text-[#94A3B8] text-sm">{feature.desc}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

function InfoBox({ type = 'info', children }) {
  const styles = {
    info: 'bg-[#3B82F6]/10 border-[#3B82F6]/30 text-[#3B82F6]',
    warning: 'bg-[#F59E0B]/10 border-[#F59E0B]/30 text-[#F59E0B]',
    success: 'bg-[#10B981]/10 border-[#10B981]/30 text-[#10B981]',
  };

  return (
    <div className={`border rounded-lg p-4 mt-4 ${styles[type]}`}>
      <p className="text-sm">{children}</p>
    </div>
  );
}