from fastapi import FastAPI, APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
from jose import JWTError, jwt
import base64

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
SECRET_KEY = os.environ.get('SECRET_KEY', 'your-secret-key-change-in-production-123456789')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30 * 24 * 60  # 30 days

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Models
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    full_name: str
    role: str  # manager, developer, tester
    avatar: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    role: str
    signup_code: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: User

class Project(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: Optional[str] = None
    created_by: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    status: str = "active"  # active, archived

class ProjectCreate(BaseModel):
    name: str
    description: Optional[str] = None

class Phase(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    project_id: str
    name: str
    version: Optional[str] = None
    type: str  # initial, development, staging, production
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PhaseCreate(BaseModel):
    name: str
    version: Optional[str] = None
    type: str

class Task(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    project_id: str
    phase_id: str
    title: str
    description: Optional[str] = None
    status: str = "todo"  # todo, inprogress, blocked, done
    priority: str = "medium"  # low, medium, high
    assigned_to: Optional[str] = None
    created_by: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TaskCreate(BaseModel):
    title: str
    description: Optional[str] = None
    phase_id: str
    priority: str = "medium"
    assigned_to: Optional[str] = None

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    priority: Optional[str] = None
    assigned_to: Optional[str] = None

class Issue(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    project_id: str
    phase_id: str
    task_id: Optional[str] = None
    test_case_id: Optional[str] = None
    title: str
    description: str
    severity: str = "medium"  # low, medium, high, critical
    status: str = "open"  # open, inprogress, resolved, closed
    assigned_to: Optional[str] = None
    reported_by: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    resolved_at: Optional[datetime] = None

class IssueCreate(BaseModel):
    phase_id: str
    task_id: Optional[str] = None
    test_case_id: Optional[str] = None
    title: str
    description: str
    severity: str = "medium"
    assigned_to: Optional[str] = None

class IssueUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    severity: Optional[str] = None
    status: Optional[str] = None
    assigned_to: Optional[str] = None

class TestCase(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    project_id: str
    phase_id: str
    title: str
    steps: str
    expected_result: str
    actual_result: Optional[str] = None
    status: str = "pending"  # pending, pass, fail
    created_by: str
    executed_by: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    executed_at: Optional[datetime] = None

class TestCaseCreate(BaseModel):
    phase_id: str
    title: str
    steps: str
    expected_result: str

class TestCaseUpdate(BaseModel):
    title: Optional[str] = None
    steps: Optional[str] = None
    expected_result: Optional[str] = None
    actual_result: Optional[str] = None
    status: Optional[str] = None

class Comment(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    entity_type: str  # task, issue, testcase
    entity_id: str
    user_id: str
    content: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CommentCreate(BaseModel):
    entity_type: str
    entity_id: str
    content: str

class Notification(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    title: str
    message: str
    type: str  # assignment, update, validation
    entity_type: str
    entity_id: str
    read: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Activity(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    action: str
    entity_type: str
    entity_id: str
    details: Optional[Dict[str, Any]] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Utility functions
def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(token: str = Depends(oauth2_scheme)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    
    user = await db.users.find_one({"id": user_id}, {"_id": 0, "password": 0})
    if user is None:
        raise credentials_exception
    
    if isinstance(user.get('created_at'), str):
        user['created_at'] = datetime.fromisoformat(user['created_at'])
    
    return User(**user)

async def create_notification(user_id: str, title: str, message: str, notification_type: str, entity_type: str, entity_id: str):
    notification = Notification(
        user_id=user_id,
        title=title,
        message=message,
        type=notification_type,
        entity_type=entity_type,
        entity_id=entity_id
    )
    doc = notification.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.notifications.insert_one(doc)

async def create_activity(user_id: str, action: str, entity_type: str, entity_id: str, details: Optional[Dict] = None):
    activity = Activity(
        user_id=user_id,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        details=details
    )
    doc = activity.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.activities.insert_one(doc)

# Auth endpoints
@api_router.post("/auth/register", response_model=Token)
async def register(user_data: UserCreate):
    # Validate signup code
    required_code = os.environ.get('SIGNUP_CODE', '')
    if user_data.signup_code != required_code:
        raise HTTPException(status_code=400, detail="Invalid signup code")
    
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    hashed_password = get_password_hash(user_data.password)
    user = User(
        email=user_data.email,
        full_name=user_data.full_name,
        role=user_data.role
    )
    
    user_dict = user.model_dump()
    user_dict['password'] = hashed_password
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    
    await db.users.insert_one(user_dict)
    
    access_token = create_access_token(data={"sub": user.id})
    return Token(access_token=access_token, token_type="bearer", user=user)

@api_router.post("/auth/login", response_model=Token)
async def login(user_data: UserLogin):
    user = await db.users.find_one({"email": user_data.email})
    if not user or not verify_password(user_data.password, user['password']):
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    
    if isinstance(user.get('created_at'), str):
        user['created_at'] = datetime.fromisoformat(user['created_at'])
    
    user_obj = User(**{k: v for k, v in user.items() if k != 'password'})
    access_token = create_access_token(data={"sub": user_obj.id})
    return Token(access_token=access_token, token_type="bearer", user=user_obj)

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

# Project endpoints
@api_router.post("/projects", response_model=Project)
async def create_project(project_data: ProjectCreate, current_user: User = Depends(get_current_user)):
    project = Project(
        name=project_data.name,
        description=project_data.description,
        created_by=current_user.id
    )
    
    doc = project.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.projects.insert_one(doc)
    
    await create_activity(current_user.id, "created", "project", project.id)
    
    return project

@api_router.get("/projects", response_model=List[Project])
async def get_projects(current_user: User = Depends(get_current_user)):
    projects = await db.projects.find({}, {"_id": 0}).to_list(1000)
    for proj in projects:
        if isinstance(proj.get('created_at'), str):
            proj['created_at'] = datetime.fromisoformat(proj['created_at'])
    return projects

@api_router.get("/projects/{project_id}", response_model=Project)
async def get_project(project_id: str, current_user: User = Depends(get_current_user)):
    project = await db.projects.find_one({"id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if isinstance(project.get('created_at'), str):
        project['created_at'] = datetime.fromisoformat(project['created_at'])
    return Project(**project)

@api_router.delete("/projects/{project_id}")
async def delete_project(project_id: str, current_user: User = Depends(get_current_user)):
    if current_user.role != "manager":
        raise HTTPException(status_code=403, detail="Only managers can delete projects")
    
    project = await db.projects.find_one({"id": project_id})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Delete all related data
    await db.projects.delete_one({"id": project_id})
    await db.phases.delete_many({"project_id": project_id})
    await db.tasks.delete_many({"project_id": project_id})
    await db.issues.delete_many({"project_id": project_id})
    await db.testcases.delete_many({"project_id": project_id})
    
    await create_activity(current_user.id, "deleted", "project", project_id)
    
    return {"success": True, "message": "Project deleted successfully"}

# Phase endpoints
@api_router.post("/projects/{project_id}/phases", response_model=Phase)
async def create_phase(project_id: str, phase_data: PhaseCreate, current_user: User = Depends(get_current_user)):
    project = await db.projects.find_one({"id": project_id})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    phase = Phase(
        project_id=project_id,
        name=phase_data.name,
        version=phase_data.version,
        type=phase_data.type
    )
    
    doc = phase.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.phases.insert_one(doc)
    
    await create_activity(current_user.id, "created", "phase", phase.id)
    
    return phase

@api_router.get("/projects/{project_id}/phases", response_model=List[Phase])
async def get_phases(project_id: str, current_user: User = Depends(get_current_user)):
    phases = await db.phases.find({"project_id": project_id}, {"_id": 0}).to_list(1000)
    for phase in phases:
        if isinstance(phase.get('created_at'), str):
            phase['created_at'] = datetime.fromisoformat(phase['created_at'])
    return phases

@api_router.delete("/phases/{phase_id}")
async def delete_phase(phase_id: str, current_user: User = Depends(get_current_user)):
    if current_user.role != "manager":
        raise HTTPException(status_code=403, detail="Only managers can delete phases")
    
    phase = await db.phases.find_one({"id": phase_id})
    if not phase:
        raise HTTPException(status_code=404, detail="Phase not found")
    
    # Delete all related data
    await db.phases.delete_one({"id": phase_id})
    await db.tasks.delete_many({"phase_id": phase_id})
    await db.issues.delete_many({"phase_id": phase_id})
    await db.testcases.delete_many({"phase_id": phase_id})
    
    await create_activity(current_user.id, "deleted", "phase", phase_id)
    
    return {"success": True, "message": "Phase deleted successfully"}

# Task endpoints
@api_router.post("/projects/{project_id}/tasks", response_model=Task)
async def create_task(project_id: str, task_data: TaskCreate, current_user: User = Depends(get_current_user)):
    task = Task(
        project_id=project_id,
        phase_id=task_data.phase_id,
        title=task_data.title,
        description=task_data.description,
        priority=task_data.priority,
        assigned_to=task_data.assigned_to,
        created_by=current_user.id
    )
    
    doc = task.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    await db.tasks.insert_one(doc)
    
    await create_activity(current_user.id, "created", "task", task.id)
    
    if task.assigned_to:
        await create_notification(
            task.assigned_to,
            "Task Assigned",
            f"You have been assigned to task: {task.title}",
            "assignment",
            "task",
            task.id
        )
    
    return task

@api_router.get("/projects/{project_id}/tasks", response_model=List[Task])
async def get_tasks(project_id: str, phase_id: Optional[str] = None, current_user: User = Depends(get_current_user)):
    query = {"project_id": project_id}
    if phase_id:
        query["phase_id"] = phase_id
    
    tasks = await db.tasks.find(query, {"_id": 0}).to_list(1000)
    for task in tasks:
        if isinstance(task.get('created_at'), str):
            task['created_at'] = datetime.fromisoformat(task['created_at'])
        if isinstance(task.get('updated_at'), str):
            task['updated_at'] = datetime.fromisoformat(task['updated_at'])
    return tasks

@api_router.get("/tasks/{task_id}", response_model=Task)
async def get_task(task_id: str, current_user: User = Depends(get_current_user)):
    task = await db.tasks.find_one({"id": task_id}, {"_id": 0})
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    if isinstance(task.get('created_at'), str):
        task['created_at'] = datetime.fromisoformat(task['created_at'])
    if isinstance(task.get('updated_at'), str):
        task['updated_at'] = datetime.fromisoformat(task['updated_at'])
    return Task(**task)

@api_router.patch("/tasks/{task_id}", response_model=Task)
async def update_task(task_id: str, task_update: TaskUpdate, current_user: User = Depends(get_current_user)):
    task = await db.tasks.find_one({"id": task_id}, {"_id": 0})
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    update_data = task_update.model_dump(exclude_unset=True)
    update_data['updated_at'] = datetime.now(timezone.utc).isoformat()
    
    await db.tasks.update_one({"id": task_id}, {"$set": update_data})
    
    await create_activity(current_user.id, "updated", "task", task_id, update_data)
    
    if 'assigned_to' in update_data and update_data['assigned_to']:
        await create_notification(
            update_data['assigned_to'],
            "Task Updated",
            f"Task has been updated: {task['title']}",
            "update",
            "task",
            task_id
        )
    
    updated_task = await db.tasks.find_one({"id": task_id}, {"_id": 0})
    if isinstance(updated_task.get('created_at'), str):
        updated_task['created_at'] = datetime.fromisoformat(updated_task['created_at'])
    if isinstance(updated_task.get('updated_at'), str):
        updated_task['updated_at'] = datetime.fromisoformat(updated_task['updated_at'])
    return Task(**updated_task)

@api_router.delete("/tasks/{task_id}")
async def delete_task(task_id: str, current_user: User = Depends(get_current_user)):
    if current_user.role != "manager":
        raise HTTPException(status_code=403, detail="Only managers can delete tasks")
    
    task = await db.tasks.find_one({"id": task_id})
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    await db.tasks.delete_one({"id": task_id})
    await db.comments.delete_many({"entity_type": "task", "entity_id": task_id})
    
    await create_activity(current_user.id, "deleted", "task", task_id)
    
    return {"success": True, "message": "Task deleted successfully"}

# Issue endpoints
@api_router.post("/projects/{project_id}/issues", response_model=Issue)
async def create_issue(project_id: str, issue_data: IssueCreate, current_user: User = Depends(get_current_user)):
    issue = Issue(
        project_id=project_id,
        phase_id=issue_data.phase_id,
        task_id=issue_data.task_id,
        test_case_id=issue_data.test_case_id,
        title=issue_data.title,
        description=issue_data.description,
        severity=issue_data.severity,
        assigned_to=issue_data.assigned_to,
        reported_by=current_user.id
    )
    
    doc = issue.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.issues.insert_one(doc)
    
    await create_activity(current_user.id, "created", "issue", issue.id)
    
    if issue.assigned_to:
        await create_notification(
            issue.assigned_to,
            "Bug Assigned",
            f"You have been assigned to fix: {issue.title}",
            "assignment",
            "issue",
            issue.id
        )
    
    return issue

@api_router.get("/projects/{project_id}/issues", response_model=List[Issue])
async def get_issues(project_id: str, phase_id: Optional[str] = None, current_user: User = Depends(get_current_user)):
    query = {"project_id": project_id}
    if phase_id:
        query["phase_id"] = phase_id
    
    issues = await db.issues.find(query, {"_id": 0}).to_list(1000)
    for issue in issues:
        if isinstance(issue.get('created_at'), str):
            issue['created_at'] = datetime.fromisoformat(issue['created_at'])
        if issue.get('resolved_at') and isinstance(issue['resolved_at'], str):
            issue['resolved_at'] = datetime.fromisoformat(issue['resolved_at'])
    return issues

@api_router.patch("/issues/{issue_id}", response_model=Issue)
async def update_issue(issue_id: str, issue_update: IssueUpdate, current_user: User = Depends(get_current_user)):
    issue = await db.issues.find_one({"id": issue_id}, {"_id": 0})
    if not issue:
        raise HTTPException(status_code=404, detail="Issue not found")
    
    update_data = issue_update.model_dump(exclude_unset=True)
    
    if 'status' in update_data and update_data['status'] in ['resolved', 'closed']:
        update_data['resolved_at'] = datetime.now(timezone.utc).isoformat()
    
    await db.issues.update_one({"id": issue_id}, {"$set": update_data})
    
    await create_activity(current_user.id, "updated", "issue", issue_id, update_data)
    
    if 'status' in update_data and update_data['status'] == 'resolved':
        await create_notification(
            issue['reported_by'],
            "Bug Fixed",
            f"Bug has been fixed and needs validation: {issue['title']}",
            "validation",
            "issue",
            issue_id
        )
    
    updated_issue = await db.issues.find_one({"id": issue_id}, {"_id": 0})
    if isinstance(updated_issue.get('created_at'), str):
        updated_issue['created_at'] = datetime.fromisoformat(updated_issue['created_at'])
    if updated_issue.get('resolved_at') and isinstance(updated_issue['resolved_at'], str):
        updated_issue['resolved_at'] = datetime.fromisoformat(updated_issue['resolved_at'])
    return Issue(**updated_issue)

# Test Case endpoints
@api_router.post("/projects/{project_id}/testcases", response_model=TestCase)
async def create_testcase(project_id: str, testcase_data: TestCaseCreate, current_user: User = Depends(get_current_user)):
    testcase = TestCase(
        project_id=project_id,
        phase_id=testcase_data.phase_id,
        title=testcase_data.title,
        steps=testcase_data.steps,
        expected_result=testcase_data.expected_result,
        created_by=current_user.id
    )
    
    doc = testcase.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.testcases.insert_one(doc)
    
    await create_activity(current_user.id, "created", "testcase", testcase.id)
    
    return testcase

@api_router.get("/projects/{project_id}/testcases", response_model=List[TestCase])
async def get_testcases(project_id: str, phase_id: Optional[str] = None, current_user: User = Depends(get_current_user)):
    query = {"project_id": project_id}
    if phase_id:
        query["phase_id"] = phase_id
    
    testcases = await db.testcases.find(query, {"_id": 0}).to_list(1000)
    for tc in testcases:
        if isinstance(tc.get('created_at'), str):
            tc['created_at'] = datetime.fromisoformat(tc['created_at'])
        if tc.get('executed_at') and isinstance(tc['executed_at'], str):
            tc['executed_at'] = datetime.fromisoformat(tc['executed_at'])
    return testcases

@api_router.patch("/testcases/{testcase_id}", response_model=TestCase)
async def update_testcase(testcase_id: str, testcase_update: TestCaseUpdate, current_user: User = Depends(get_current_user)):
    testcase = await db.testcases.find_one({"id": testcase_id}, {"_id": 0})
    if not testcase:
        raise HTTPException(status_code=404, detail="Test case not found")
    
    update_data = testcase_update.model_dump(exclude_unset=True)
    
    if 'status' in update_data and update_data['status'] in ['pass', 'fail']:
        update_data['executed_at'] = datetime.now(timezone.utc).isoformat()
        update_data['executed_by'] = current_user.id
    
    await db.testcases.update_one({"id": testcase_id}, {"$set": update_data})
    
    await create_activity(current_user.id, "updated", "testcase", testcase_id, update_data)
    
    updated_testcase = await db.testcases.find_one({"id": testcase_id}, {"_id": 0})
    if isinstance(updated_testcase.get('created_at'), str):
        updated_testcase['created_at'] = datetime.fromisoformat(updated_testcase['created_at'])
    if updated_testcase.get('executed_at') and isinstance(updated_testcase['executed_at'], str):
        updated_testcase['executed_at'] = datetime.fromisoformat(updated_testcase['executed_at'])
    return TestCase(**updated_testcase)

# Comment endpoints
@api_router.post("/comments", response_model=Comment)
async def create_comment(comment_data: CommentCreate, current_user: User = Depends(get_current_user)):
    comment = Comment(
        entity_type=comment_data.entity_type,
        entity_id=comment_data.entity_id,
        user_id=current_user.id,
        content=comment_data.content
    )
    
    doc = comment.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.comments.insert_one(doc)
    
    return comment

@api_router.get("/comments/{entity_type}/{entity_id}", response_model=List[Comment])
async def get_comments(entity_type: str, entity_id: str, current_user: User = Depends(get_current_user)):
    comments = await db.comments.find(
        {"entity_type": entity_type, "entity_id": entity_id},
        {"_id": 0}
    ).to_list(1000)
    for comment in comments:
        if isinstance(comment.get('created_at'), str):
            comment['created_at'] = datetime.fromisoformat(comment['created_at'])
    return comments

# Notification endpoints
@api_router.get("/notifications", response_model=List[Notification])
async def get_notifications(current_user: User = Depends(get_current_user)):
    notifications = await db.notifications.find(
        {"user_id": current_user.id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    for notif in notifications:
        if isinstance(notif.get('created_at'), str):
            notif['created_at'] = datetime.fromisoformat(notif['created_at'])
    return notifications

@api_router.patch("/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str, current_user: User = Depends(get_current_user)):
    await db.notifications.update_one(
        {"id": notification_id, "user_id": current_user.id},
        {"$set": {"read": True}}
    )
    return {"success": True}

# Dashboard endpoints
@api_router.get("/dashboard/overview")
async def get_dashboard_overview(current_user: User = Depends(get_current_user)):
    projects_count = await db.projects.count_documents({})
    tasks_count = await db.tasks.count_documents({})
    issues_count = await db.issues.count_documents({"status": {"$ne": "closed"}})
    
    my_tasks = await db.tasks.find({"assigned_to": current_user.id}, {"_id": 0}).to_list(100)
    my_issues = await db.issues.find({"assigned_to": current_user.id}, {"_id": 0}).to_list(100)
    
    return {
        "projects_count": projects_count,
        "tasks_count": tasks_count,
        "open_issues_count": issues_count,
        "my_tasks": len(my_tasks),
        "my_issues": len(my_issues)
    }

@api_router.get("/dashboard/team-workload")
async def get_team_workload(project_id: Optional[str] = None, current_user: User = Depends(get_current_user)):
    query = {}
    if project_id:
        query["project_id"] = project_id
    
    tasks = await db.tasks.find(query, {"_id": 0}).to_list(1000)
    issues = await db.issues.find(query, {"_id": 0}).to_list(1000)
    users = await db.users.find({}, {"_id": 0, "password": 0}).to_list(1000)
    
    workload = {}
    for user in users:
        user_tasks = [t for t in tasks if t.get('assigned_to') == user['id']]
        user_issues = [i for i in issues if i.get('assigned_to') == user['id']]
        workload[user['id']] = {
            "user": user,
            "tasks": len(user_tasks),
            "issues": len(user_issues),
            "total": len(user_tasks) + len(user_issues)
        }
    
    return workload

@api_router.get("/users", response_model=List[User])
async def get_users(current_user: User = Depends(get_current_user)):
    users = await db.users.find({}, {"_id": 0, "password": 0}).to_list(1000)
    for user in users:
        if isinstance(user.get('created_at'), str):
            user['created_at'] = datetime.fromisoformat(user['created_at'])
    return users

@api_router.delete("/users/{user_id}")
async def delete_user(user_id: str, current_user: User = Depends(get_current_user)):
    if current_user.role != "manager":
        raise HTTPException(status_code=403, detail="Only managers can delete users")
    
    if user_id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot delete yourself")
    
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    await db.users.delete_one({"id": user_id})
    
    # Unassign tasks and issues
    await db.tasks.update_many({"assigned_to": user_id}, {"$set": {"assigned_to": None}})
    await db.issues.update_many({"assigned_to": user_id}, {"$set": {"assigned_to": None}})
    
    await create_activity(current_user.id, "deleted", "user", user_id)
    
    return {"success": True, "message": "User deleted successfully"}

# File upload endpoint
@api_router.post("/upload")
async def upload_file(file: UploadFile = File(...), current_user: User = Depends(get_current_user)):
    file_id = str(uuid.uuid4())
    file_content = await file.read()
    
    # Store file metadata and base64 encoded content in MongoDB
    file_doc = {
        "id": file_id,
        "filename": file.filename,
        "content_type": file.content_type,
        "content": base64.b64encode(file_content).decode('utf-8'),
        "uploaded_by": current_user.id,
        "uploaded_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.files.insert_one(file_doc)
    
    return {
        "file_id": file_id,
        "filename": file.filename,
        "url": f"/api/files/{file_id}"
    }

@api_router.get("/files/{file_id}")
async def get_file(file_id: str, current_user: User = Depends(get_current_user)):
    file_doc = await db.files.find_one({"id": file_id}, {"_id": 0})
    if not file_doc:
        raise HTTPException(status_code=404, detail="File not found")
    
    return {
        "id": file_doc['id'],
        "filename": file_doc['filename'],
        "content_type": file_doc['content_type'],
        "uploaded_at": file_doc['uploaded_at']
    }

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()