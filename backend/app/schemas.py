from pydantic import BaseModel , EmailStr
from datetime import date, datetime


class UserCreate(BaseModel):
    role:str
    name:str
    email:EmailStr
    password: str

class ProjectCreate(BaseModel):
    project_name: str
    project_lead: int
    member_ids: list[int]

class UserResponse(BaseModel):
    user_id: int
    name: str
    email: EmailStr
    role: str

    class Config:
        from_attributes = True


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class TestingRequestCreate(BaseModel):
    project_id: int | None = None
    project_name: str
    project_lead: str
    email : EmailStr
    priority: str
    testing_type: str
    description: str
    deadline: date
    created_by: int
    


class TestingRequestResponse(TestingRequestCreate):
    request_id: int
    status: str
    created_at: datetime
    created_by_name: str | None = None
    assigned_tester_id: int | None = None
    assigned_tester_name: str | None = None
    assigned_tester_email: str | None = None
    assigned_at: datetime | None = None
    testing_results: str | None = None

    class Config:
        from_attributes = True


class TestingRequestUpdate(BaseModel):
    testing_type: str | None = None
    priority: str | None = None
    status: str
    testing_results: str | None = None


class TestingRequestAssign(BaseModel):
    tester_id: int
    reason: str | None = None


class EligibleTesterResponse(BaseModel):
    user_id: int
    name: str
    email: EmailStr
    active_workload: int


class AssignmentHistoryResponse(BaseModel):
    history_id: int
    request_id: int
    previous_tester_id: int | None = None
    previous_tester_name: str | None = None
    new_tester_id: int
    new_tester_name: str
    assigned_by: int
    assigned_by_name: str | None = None
    reason: str | None = None
    assigned_at: datetime

class ProjectMembersUpdate(BaseModel):
    member_ids: list[int]


class ProjectResponse(BaseModel):
    project_id:int
    project_name:str
    project_lead:int
    project_lead_name: str | None = None
    member_ids: list[int] = []

    class Config:
        from_attributes=True