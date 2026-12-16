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

    class Config:
        from_attributes = True

class TestingRequestUpdate(BaseModel):
    testing_type:str
    priority:str
    status:str

class ProjectResponse(BaseModel):
    project_id:int
    project_name:str
    project_lead:int
    project_lead_name: str | None = None

    class Config:
        from_attributes=True