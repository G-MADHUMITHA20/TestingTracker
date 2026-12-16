from datetime import datetime, UTC
from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy import func, or_
from sqlalchemy.orm import Session
from app.models import (
    Projects,
    TestingAssignmentHistory,
    TestingRequest,
    User,
    UserProjectMapping,
)
from app.schemas import (
    AssignmentHistoryResponse,
    EligibleTesterResponse,
    ProjectResponse,
    TestingRequestAssign,
    TestingRequestCreate,
    TestingRequestResponse,
    TestingRequestUpdate,
)
from app.database import get_db


router = APIRouter()

VALID_STATUSES = {"Pending", "Assigned", "In Progress", "Completed", "Blocked"}
ACTIVE_WORKLOAD_STATUSES = ("Assigned", "In Progress", "Blocked")
TESTER_ALLOWED_TRANSITIONS = {
    "Assigned": {"Assigned", "In Progress", "Blocked", "Completed"},
    "In Progress": {"In Progress", "Blocked", "Completed"},
    "Blocked": {"In Progress", "Blocked", "Completed"},
    "Completed": {"Completed"},
}


def _get_acting_user(db: Session, acting_user_id: int | None) -> User:
    """Resolve and validate the authenticated acting user from X-User-Id."""
    if acting_user_id is None:
        raise HTTPException(status_code=401, detail="Authentication required (X-User-Id)")
    acting_user = db.query(User).filter(User.user_id == acting_user_id).first()
    if not acting_user:
        raise HTTPException(status_code=401, detail="Unauthorized user")
    return acting_user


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
        acting_user = _get_acting_user(db, acting_user_id)
        is_self = acting_user.user_id == target_user_id
        is_admin = allow_admin and acting_user.role == "admin"
        if not is_self and not is_admin:
            raise HTTPException(
                status_code=403,
                detail="Not authorized to access another user's resources",
            )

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


def _resolve_request_project(db: Session, req: TestingRequest) -> Projects | None:
    """Find the project associated with a testing request."""
    if req.project_id is not None:
        return db.query(Projects).filter(Projects.project_id == req.project_id).first()
    return db.query(Projects).filter(Projects.project_name == req.project_name).first()


def _serialize_request(
    db: Session,
    req: TestingRequest,
    users_by_id: dict[int, User] | None = None,
) -> TestingRequestResponse:
    """Serialize a TestingRequest with creator and assigned tester metadata."""
    if users_by_id is None:
        ids = {uid for uid in (req.created_by, req.assigned_tester_id) if uid is not None}
        users_by_id = (
            {u.user_id: u for u in db.query(User).filter(User.user_id.in_(ids)).all()}
            if ids
            else {}
        )

    creator = users_by_id.get(req.created_by)
    tester = users_by_id.get(req.assigned_tester_id) if req.assigned_tester_id else None

    return TestingRequestResponse(
        request_id=req.request_id,
        project_id=req.project_id,
        project_name=req.project_name,
        project_lead=req.project_lead,
        email=req.email,
        priority=req.priority,
        testing_type=req.testing_type,
        description=req.description,
        deadline=req.deadline,
        status=req.status,
        created_by=req.created_by,
        created_at=req.created_at,
        created_by_name=creator.name if creator else None,
        assigned_tester_id=req.assigned_tester_id,
        assigned_tester_name=tester.name if tester else None,
        assigned_tester_email=tester.email if tester else None,
        assigned_at=req.assigned_at,
        testing_results=req.testing_results,
    )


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
        status="Pending",
        created_by=request.created_by,
    )

    db.add(new_request)
    db.commit()
    db.refresh(new_request)

    return _serialize_request(db, new_request)


@router.get("/requests", response_model=list[TestingRequestResponse])
def get_request(db: Session = Depends(get_db)):
    requests_list = (
        db.query(TestingRequest).order_by(TestingRequest.request_id.desc()).all()
    )
    user_ids = {
        uid
        for r in requests_list
        for uid in (r.created_by, r.assigned_tester_id)
        if uid is not None
    }
    users_by_id = (
        {u.user_id: u for u in db.query(User).filter(User.user_id.in_(user_ids)).all()}
        if user_ids
        else {}
    )
    return [_serialize_request(db, req, users_by_id) for req in requests_list]


@router.get(
    "/requests/{request_id}/eligible-testers",
    response_model=list[EligibleTesterResponse],
)
def get_eligible_testers(
    request_id: int,
    db: Session = Depends(get_db),
    x_user_id: int | None = Header(default=None, alias="X-User-Id"),
):
    acting_user = _get_acting_user(db, x_user_id)
    if acting_user.role != "admin":
        raise HTTPException(
            status_code=403,
            detail="Only Admin can view eligible testers for assignment",
        )

    req = db.query(TestingRequest).filter(TestingRequest.request_id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")

    project = _resolve_request_project(db, req)
    if not project:
        return []

    eligible_testers = (
        db.query(User)
        .outerjoin(
            UserProjectMapping,
            (UserProjectMapping.user_id == User.user_id)
            & (UserProjectMapping.project_id == project.project_id),
        )
        .filter(
            func.lower(func.trim(User.role)) == "tester",
            or_(
                User.user_id == project.project_lead,
                UserProjectMapping.project_id == project.project_id,
            ),
        )
        .distinct()
        .order_by(User.name.asc())
        .all()
    )

    if not eligible_testers:
        return []

    tester_ids = [t.user_id for t in eligible_testers]
    workload_rows = (
        db.query(TestingRequest.assigned_tester_id, func.count(TestingRequest.request_id))
        .filter(
            TestingRequest.assigned_tester_id.in_(tester_ids),
            TestingRequest.status.in_(ACTIVE_WORKLOAD_STATUSES),
        )
        .group_by(TestingRequest.assigned_tester_id)
        .all()
    )
    workload_map = {tester_id: count for tester_id, count in workload_rows}

    result = [
        EligibleTesterResponse(
            user_id=t.user_id,
            name=t.name,
            email=t.email,
            active_workload=workload_map.get(t.user_id, 0),
        )
        for t in eligible_testers
    ]
    result.sort(key=lambda item: (item.active_workload, item.name.lower()))
    return result


@router.post("/requests/{request_id}/assign", response_model=TestingRequestResponse)
def assign_tester(
    request_id: int,
    assignment: TestingRequestAssign,
    db: Session = Depends(get_db),
    x_user_id: int | None = Header(default=None, alias="X-User-Id"),
):
    acting_user = _get_acting_user(db, x_user_id)
    if acting_user.role != "admin":
        raise HTTPException(
            status_code=403,
            detail="Only Admin can assign or reassign testing requests",
        )

    req = db.query(TestingRequest).filter(TestingRequest.request_id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")

    if req.status == "Completed":
        raise HTTPException(
            status_code=400,
            detail="Completed requests cannot be reassigned without reopening",
        )

    tester = db.query(User).filter(User.user_id == assignment.tester_id).first()
    if not tester or (tester.role or "").strip().lower() != "tester":
        raise HTTPException(status_code=400, detail="Selected user is not a valid tester")

    project = _resolve_request_project(db, req)
    if not project:
        raise HTTPException(status_code=404, detail="Associated project not found")

    if not _is_user_assigned_to_project(db, tester.user_id, project):
        raise HTTPException(
            status_code=403,
            detail="Selected tester is not assigned to this project",
        )

    if req.assigned_tester_id == tester.user_id:
        raise HTTPException(
            status_code=400,
            detail="Request is already assigned to this tester",
        )

    previous_tester_id = req.assigned_tester_id
    history_entry = TestingAssignmentHistory(
        request_id=req.request_id,
        previous_tester_id=previous_tester_id,
        new_tester_id=tester.user_id,
        assigned_by=acting_user.user_id,
        reason=assignment.reason.strip() if assignment.reason else None,
        assigned_at=datetime.now(UTC),
    )

    if req.project_id is None:
        req.project_id = project.project_id
    req.assigned_tester_id = tester.user_id
    req.assigned_at = datetime.now(UTC)
    req.status = "Assigned"

    db.add(history_entry)
    db.commit()
    db.refresh(req)

    return _serialize_request(db, req)


@router.get(
    "/requests/{request_id}/history",
    response_model=list[AssignmentHistoryResponse],
)
def get_assignment_history(
    request_id: int,
    db: Session = Depends(get_db),
    x_user_id: int | None = Header(default=None, alias="X-User-Id"),
):
    acting_user = _get_acting_user(db, x_user_id)
    req = db.query(TestingRequest).filter(TestingRequest.request_id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")

    project = _resolve_request_project(db, req)
    is_project_member = (
        project is not None and _is_user_assigned_to_project(db, acting_user.user_id, project)
    )
    if (
        acting_user.role != "admin"
        and req.created_by != acting_user.user_id
        and req.assigned_tester_id != acting_user.user_id
        and not is_project_member
    ):
        raise HTTPException(status_code=403, detail="Not authorized to view assignment history")

    entries = (
        db.query(TestingAssignmentHistory)
        .filter(TestingAssignmentHistory.request_id == request_id)
        .order_by(
            TestingAssignmentHistory.assigned_at.desc(),
            TestingAssignmentHistory.history_id.desc(),
        )
        .all()
    )

    user_ids = {
        uid
        for e in entries
        for uid in (e.previous_tester_id, e.new_tester_id, e.assigned_by)
        if uid is not None
    }
    users_by_id = (
        {u.user_id: u for u in db.query(User).filter(User.user_id.in_(user_ids)).all()}
        if user_ids
        else {}
    )

    return [
        AssignmentHistoryResponse(
            history_id=e.history_id,
            request_id=e.request_id,
            previous_tester_id=e.previous_tester_id,
            previous_tester_name=(
                users_by_id[e.previous_tester_id].name
                if e.previous_tester_id in users_by_id
                else None
            ),
            new_tester_id=e.new_tester_id,
            new_tester_name=(
                users_by_id[e.new_tester_id].name
                if e.new_tester_id in users_by_id
                else "Unknown"
            ),
            assigned_by=e.assigned_by,
            assigned_by_name=(
                users_by_id[e.assigned_by].name
                if e.assigned_by in users_by_id
                else None
            ),
            reason=e.reason,
            assigned_at=e.assigned_at,
        )
        for e in entries
    ]


@router.put("/requests/{request_id}", response_model=TestingRequestResponse)
def update_request(
    request_id: int,
    request_update: TestingRequestUpdate,
    db: Session = Depends(get_db),
    x_user_id: int | None = Header(default=None, alias="X-User-Id"),
):
    acting_user = _get_acting_user(db, x_user_id)
    req = db.query(TestingRequest).filter(TestingRequest.request_id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")

    if request_update.status not in VALID_STATUSES:
        raise HTTPException(status_code=400, detail="Invalid status value")

    if acting_user.role == "admin":
        if request_update.testing_type is not None:
            req.testing_type = request_update.testing_type
        if request_update.priority is not None:
            req.priority = request_update.priority
        if request_update.status == "Pending" and req.assigned_tester_id is not None:
            req.assigned_tester_id = None
            req.assigned_at = None
        if (
            request_update.status == "Assigned"
            and req.assigned_tester_id is None
        ):
            raise HTTPException(
                status_code=400,
                detail="Assign a tester before setting status to Assigned",
            )
        req.status = request_update.status
        if request_update.testing_results is not None:
            req.testing_results = request_update.testing_results
    elif acting_user.role == "tester":
        if req.assigned_tester_id != acting_user.user_id:
            raise HTTPException(
                status_code=403,
                detail="Only the assigned tester can update this request's status",
            )
        allowed_next = TESTER_ALLOWED_TRANSITIONS.get(req.status, set())
        if request_update.status not in allowed_next:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid status transition from {req.status} to {request_update.status}",
            )
        req.status = request_update.status
        if request_update.testing_results is not None:
            req.testing_results = request_update.testing_results
    elif acting_user.role == "user":
        if req.created_by != acting_user.user_id or req.status != "Pending":
            raise HTTPException(
                status_code=403,
                detail="Requesters can only edit their own Pending requests",
            )
        if request_update.status != req.status:
            raise HTTPException(
                status_code=403,
                detail="Requesters cannot change testing execution status",
            )
        if request_update.testing_type is not None:
            req.testing_type = request_update.testing_type
        if request_update.priority is not None:
            req.priority = request_update.priority
    else:
        raise HTTPException(status_code=403, detail="Unauthorized role")

    db.commit()
    db.refresh(req)

    return _serialize_request(db, req)


@router.delete("/requests/{request_id}")
def delete_request(
    request_id: int,
    db: Session = Depends(get_db),
    x_user_id: int | None = Header(default=None, alias="X-User-Id"),
):
    acting_user = _get_acting_user(db, x_user_id)
    db_request = db.query(TestingRequest).filter(TestingRequest.request_id == request_id).first()

    if not db_request:
        raise HTTPException(status_code=404, detail="Request not found")

    if acting_user.role != "admin" and not (
        acting_user.role == "user"
        and db_request.created_by == acting_user.user_id
        and db_request.status == "Pending"
    ):
        raise HTTPException(status_code=403, detail="Not authorized to delete this request")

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
