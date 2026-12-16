from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy import or_
from sqlalchemy.orm import Session
from app.models import TestingRequest, Projects, User, UserProjectMapping
from app.schemas import TestingRequestResponse, TestingRequestCreate, TestingRequestUpdate, ProjectResponse
from app.database import get_db


router = APIRouter()


def _verify_user_access(
    db: Session,
    target_user_id: int,
    acting_user_id: int | None,
    allow_admin: bool = False,
) -> User:
    """Ensure the target user exists and any acting user header is authorized."""
    target_user = db.query(User).filter(User.user_id == target_user_id).first()
    if not target_user:
        raise HTTPException(status_code=404, detail="User not found")

    if acting_user_id is not None:
        acting_user = db.query(User).filter(User.user_id == acting_user_id).first()
        if not acting_user:
            raise HTTPException(status_code=401, detail="Unauthorized user")
        is_self = acting_user.user_id == target_user_id
        is_admin = allow_admin and acting_user.role == "admin"
        if not is_self and not is_admin:
            raise HTTPException(status_code=403, detail="Not authorized to access another user's resources")

    return target_user


def _is_user_assigned_to_project(db: Session, user_id: int, project: Projects) -> bool:
    """Return True if user is the project lead or an assigned project member."""
    if project.project_lead == user_id:
        return True
    mapping = (
        db.query(UserProjectMapping)
        .filter(
            UserProjectMapping.project_id == project.project_id,
            UserProjectMapping.user_id == user_id,
        )
        .first()
    )
    return mapping is not None


@router.post("/requests", response_model=TestingRequestResponse)
def create_request(
    request: TestingRequestCreate,
    db: Session = Depends(get_db),
    x_user_id: int | None = Header(default=None, alias="X-User-Id"),
):
    _verify_user_access(db, request.created_by, x_user_id, allow_admin=False)

    project = None
    if request.project_id is not None:
        project = db.query(Projects).filter(Projects.project_id == request.project_id).first()
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")
        if not _is_user_assigned_to_project(db, request.created_by, project):
            raise HTTPException(status_code=403, detail="User is not assigned to this project")
    else:
        candidates = (
            db.query(Projects)
            .outerjoin(UserProjectMapping, Projects.project_id == UserProjectMapping.project_id)
            .filter(
                Projects.project_name == request.project_name,
                or_(
                    Projects.project_lead == request.created_by,
                    UserProjectMapping.user_id == request.created_by,
                ),
            )
            .distinct()
            .all()
        )
        if not candidates:
            raise HTTPException(status_code=403, detail="User is not assigned to this project")
        project = candidates[0]

    lead_user = db.query(User).filter(User.user_id == project.project_lead).first()

    new_request = TestingRequest(
        project_id=project.project_id,
        project_name=project.project_name,
        project_lead=lead_user.name if lead_user else request.project_lead,
        email=request.email,
        priority=request.priority,
        testing_type=request.testing_type,
        description=request.description,
        deadline=request.deadline,
        created_by=request.created_by,
    )

    db.add(new_request)
    db.commit()
    db.refresh(new_request)

    return new_request

@router.get("/requests" ,response_model=list[TestingRequestResponse])
def get_request( db: Session = Depends(get_db)):
    return db.query(TestingRequest).all()


@router.put("/requests/{request_id}", response_model = TestingRequestResponse)
def update_request( request_id: int , request_update :  TestingRequestUpdate, db: Session= Depends(get_db)):

    request = db.query(TestingRequest).filter(TestingRequest.request_id == request_id).first()

    if not request:
        raise HTTPException( status_code=404 , detail="Request not found" )
    
    request.testing_type = request_update.testing_type
    request.priority = request_update.priority
    request.status = request_update.status
    db.commit()
    db.refresh(request)

    return request

@router.delete("/requests/{request_id}")
def delete_request( request_id : int , db:Session = Depends(get_db)):
    db_request= db.query(TestingRequest).filter(TestingRequest.request_id == request_id).first()

    if not db_request:
        raise HTTPException(status_code =404, detail="Request not found")
    db.delete(db_request)
    db.commit()
    return {"message": "Request deleted successfully"}



@router.get("/users/{user_id}/projects", response_model=list[ProjectResponse])
def get_user_projects(
    user_id: int,
    db: Session = Depends(get_db),
    x_user_id: int | None = Header(default=None, alias="X-User-Id"),
):
    _verify_user_access(db, user_id, x_user_id, allow_admin=True)

    rows = (
        db.query(Projects, User.name.label("lead_name"))
        .outerjoin(UserProjectMapping, Projects.project_id == UserProjectMapping.project_id)
        .outerjoin(User, Projects.project_lead == User.user_id)
        .filter(
            or_(
                Projects.project_lead == user_id,
                UserProjectMapping.user_id == user_id,
            )
        )
        .distinct()
        .order_by(Projects.project_id)
        .all()
    )

    return [
        ProjectResponse(
            project_id=project.project_id,
            project_name=project.project_name,
            project_lead=project.project_lead,
            project_lead_name=lead_name,
        )
        for project, lead_name in rows
    ]