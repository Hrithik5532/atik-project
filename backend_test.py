import requests
import sys
import json
from datetime import datetime

class ProjectTrackingAPITester:
    def __init__(self, base_url="https://devphase-1.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.tokens = {}  # Store tokens for different users
        self.users = {}   # Store user data
        self.projects = {}
        self.phases = {}
        self.tasks = {}
        self.issues = {}
        self.testcases = {}
        self.tests_run = 0
        self.tests_passed = 0

    def run_test(self, name, method, endpoint, expected_status, data=None, token=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if token:
            headers['Authorization'] = f'Bearer {token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            elif method == 'PATCH':
                response = requests.patch(url, json=data, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return success, response.json()
                except:
                    return success, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    print(f"   Response: {response.json()}")
                except:
                    print(f"   Response: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_user_registration(self, role, email_suffix):
        """Test user registration for different roles"""
        timestamp = datetime.now().strftime('%H%M%S')
        email = f"test_{role}_{timestamp}@{email_suffix}.com"
        
        success, response = self.run_test(
            f"Register {role}",
            "POST",
            "auth/register",
            200,
            data={
                "email": email,
                "password": "TestPass123!",
                "full_name": f"Test {role.title()}",
                "role": role
            }
        )
        
        if success and 'access_token' in response:
            self.tokens[role] = response['access_token']
            self.users[role] = response['user']
            print(f"   ✅ {role} registered with email: {email}")
            return True
        return False

    def test_user_login(self, role):
        """Test user login"""
        if role not in self.users:
            return False
            
        success, response = self.run_test(
            f"Login {role}",
            "POST",
            "auth/login",
            200,
            data={
                "email": self.users[role]['email'],
                "password": "TestPass123!"
            }
        )
        
        if success and 'access_token' in response:
            self.tokens[role] = response['access_token']
            return True
        return False

    def test_get_current_user(self, role):
        """Test get current user endpoint"""
        success, response = self.run_test(
            f"Get current user ({role})",
            "GET",
            "auth/me",
            200,
            token=self.tokens.get(role)
        )
        return success

    def test_create_project(self):
        """Test project creation (manager only)"""
        success, response = self.run_test(
            "Create Project",
            "POST",
            "projects",
            200,
            data={
                "name": "Test Project",
                "description": "A test project for API testing"
            },
            token=self.tokens.get('manager')
        )
        
        if success and 'id' in response:
            self.projects['test_project'] = response
            return True
        return False

    def test_get_projects(self, role):
        """Test getting projects list"""
        success, response = self.run_test(
            f"Get Projects ({role})",
            "GET",
            "projects",
            200,
            token=self.tokens.get(role)
        )
        return success

    def test_create_phase(self):
        """Test phase creation"""
        if 'test_project' not in self.projects:
            return False
            
        project_id = self.projects['test_project']['id']
        success, response = self.run_test(
            "Create Phase",
            "POST",
            f"projects/{project_id}/phases",
            200,
            data={
                "name": "Development Phase",
                "version": "v1.0",
                "type": "development"
            },
            token=self.tokens.get('manager')
        )
        
        if success and 'id' in response:
            self.phases['dev_phase'] = response
            return True
        return False

    def test_create_task(self):
        """Test task creation"""
        if 'test_project' not in self.projects or 'dev_phase' not in self.phases:
            return False
            
        project_id = self.projects['test_project']['id']
        phase_id = self.phases['dev_phase']['id']
        developer_id = self.users.get('developer', {}).get('id')
        
        success, response = self.run_test(
            "Create Task",
            "POST",
            f"projects/{project_id}/tasks",
            200,
            data={
                "title": "Test Task",
                "description": "A test task for API testing",
                "phase_id": phase_id,
                "priority": "high",
                "assigned_to": developer_id
            },
            token=self.tokens.get('manager')
        )
        
        if success and 'id' in response:
            self.tasks['test_task'] = response
            return True
        return False

    def test_update_task_status(self):
        """Test task status update"""
        if 'test_task' not in self.tasks:
            return False
            
        task_id = self.tasks['test_task']['id']
        success, response = self.run_test(
            "Update Task Status",
            "PATCH",
            f"tasks/{task_id}",
            200,
            data={"status": "inprogress"},
            token=self.tokens.get('developer')
        )
        return success

    def test_create_issue(self):
        """Test issue creation"""
        if 'test_project' not in self.projects or 'dev_phase' not in self.phases:
            return False
            
        project_id = self.projects['test_project']['id']
        phase_id = self.phases['dev_phase']['id']
        developer_id = self.users.get('developer', {}).get('id')
        
        success, response = self.run_test(
            "Create Issue",
            "POST",
            f"projects/{project_id}/issues",
            200,
            data={
                "title": "Test Bug",
                "description": "A test bug for API testing",
                "severity": "high",
                "phase_id": phase_id,
                "assigned_to": developer_id
            },
            token=self.tokens.get('tester')
        )
        
        if success and 'id' in response:
            self.issues['test_issue'] = response
            return True
        return False

    def test_create_testcase(self):
        """Test test case creation"""
        if 'test_project' not in self.projects or 'dev_phase' not in self.phases:
            return False
            
        project_id = self.projects['test_project']['id']
        phase_id = self.phases['dev_phase']['id']
        
        success, response = self.run_test(
            "Create Test Case",
            "POST",
            f"projects/{project_id}/testcases",
            200,
            data={
                "title": "Test Login Functionality",
                "steps": "1. Navigate to login page\n2. Enter valid credentials\n3. Click login",
                "expected_result": "User should be logged in successfully",
                "phase_id": phase_id
            },
            token=self.tokens.get('tester')
        )
        
        if success and 'id' in response:
            self.testcases['test_case'] = response
            return True
        return False

    def test_execute_testcase(self):
        """Test test case execution"""
        if 'test_case' not in self.testcases:
            return False
            
        testcase_id = self.testcases['test_case']['id']
        success, response = self.run_test(
            "Execute Test Case",
            "PATCH",
            f"testcases/{testcase_id}",
            200,
            data={
                "actual_result": "User logged in successfully",
                "status": "pass"
            },
            token=self.tokens.get('tester')
        )
        return success

    def test_dashboard_overview(self, role):
        """Test dashboard overview"""
        success, response = self.run_test(
            f"Dashboard Overview ({role})",
            "GET",
            "dashboard/overview",
            200,
            token=self.tokens.get(role)
        )
        return success

    def test_team_workload(self):
        """Test team workload endpoint"""
        success, response = self.run_test(
            "Team Workload",
            "GET",
            "dashboard/team-workload",
            200,
            token=self.tokens.get('manager')
        )
        return success

    def test_notifications(self, role):
        """Test notifications endpoint"""
        success, response = self.run_test(
            f"Get Notifications ({role})",
            "GET",
            "notifications",
            200,
            token=self.tokens.get(role)
        )
        return success

def main():
    print("🚀 Starting Application Testing & Project Tracking System API Tests")
    print("=" * 70)
    
    tester = ProjectTrackingAPITester()
    
    # Test user registration for all roles
    print("\n📝 Testing User Registration & Authentication")
    roles = ['manager', 'developer', 'tester']
    for role in roles:
        if not tester.test_user_registration(role, 'example'):
            print(f"❌ {role} registration failed, stopping tests")
            return 1

    # Test login for all users
    print("\n🔐 Testing User Login")
    for role in roles:
        if not tester.test_user_login(role):
            print(f"❌ {role} login failed")
        if not tester.test_get_current_user(role):
            print(f"❌ Get current user failed for {role}")

    # Test project management (manager role)
    print("\n📁 Testing Project Management")
    if not tester.test_create_project():
        print("❌ Project creation failed, stopping project tests")
        return 1
    
    for role in roles:
        tester.test_get_projects(role)

    # Test phase management
    print("\n🔄 Testing Phase Management")
    if not tester.test_create_phase():
        print("❌ Phase creation failed")

    # Test task management
    print("\n✅ Testing Task Management")
    if not tester.test_create_task():
        print("❌ Task creation failed")
    else:
        tester.test_update_task_status()

    # Test issue management
    print("\n🐛 Testing Issue Management")
    tester.test_create_issue()

    # Test test case management
    print("\n🧪 Testing Test Case Management")
    if tester.test_create_testcase():
        tester.test_execute_testcase()

    # Test dashboard and analytics
    print("\n📊 Testing Dashboard & Analytics")
    for role in roles:
        tester.test_dashboard_overview(role)
        tester.test_notifications(role)
    
    tester.test_team_workload()

    # Print final results
    print("\n" + "=" * 70)
    print(f"📊 Final Results: {tester.tests_passed}/{tester.tests_run} tests passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print(f"⚠️  {tester.tests_run - tester.tests_passed} tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())