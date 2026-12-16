from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy.orm import Session
from app import models , schemas
from app.database import get_db
from app.auth import hash_password , verify_password

router = APIRouter( prefix="/users", tags=["Users"])


def _serialize_project(db: Session, project: models.Projects) -> schemas.ProjectResponse:
    lead = db.query(models.User).filter(models.User.user_id == project.project_lead).first()
    mappings = (
        db.query(models.UserProjectMapping.user_id)
        .filter(models.UserProjectMapping.project_id == project.project_id)
        .all()
    )
    return schemas.ProjectResponse(
        project_id=project.project_id,
        project_name=project.project_name,
        project_lead=project.project_lead,
        project_lead_name=lead.name if lead else None,
        member_ids=[uid for (uid,) in mappings],
    )


@router.post("/user", response_model=schemas.UserResponse)
def signup(user: schemas.UserCreate, db: Session = Depends(get_db)):
    existing_user = db.query(models.User).filter(
        models.User.email == user.email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="Email already exists"
        )

    hashed_password = hash_password(user.password)

    new_user = models.User(
        role=user.role,
        name=user.name,
        email=user.email,
        password_hash=hashed_password
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return new_user


@router.get("/", response_model= list[schemas.UserResponse])
def get_users(db:Session = Depends(get_db)):
    return db.query(models.User).order_by(models.User.user_id).all()

@router.get("/projects", response_model=list[schemas.ProjectResponse])
def get_projects(db: Session = Depends(get_db)):
    projects = db.query(models.Projects).order_by(models.Projects.project_id).all()
    if not projects:
        return []
    users_by_id = {u.user_id: u for u in db.query(models.User).all()}
    mappings = db.query(models.UserProjectMapping).all()
    members_by_proj = {}
    for m in mappings:
        members_by_proj.setdefault(m.project_id, []).append(m.user_id)
    return [
        schemas.ProjectResponse(
            project_id=p.project_id,
            project_name=p.project_name,
            project_lead=p.project_lead,
            project_lead_name=(
                users_by_id[p.project_lead].name if p.project_lead in users_by_id else None
            ),
            member_ids=members_by_proj.get(p.project_id, []),
        )
        for p in projects
    ]


@router.put("/projects/{project_id}/members", response_model=schemas.ProjectResponse)
def update_project_members(
    project_id: int,
    payload: schemas.ProjectMembersUpdate,
    db: Session = Depends(get_db),
    x_user_id: int | None = Header(default=None, alias="X-User-Id"),
):
    if x_user_id is None:
        raise HTTPException(status_code=401, detail="Authentication required (X-User-Id)")
    acting_user = db.query(models.User).filter(models.User.user_id == x_user_id).first()
    if not acting_user:
        raise HTTPException(status_code=401, detail="Unauthorized user")
    if acting_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only Admin can update project members")

    project = (
        db.query(models.Projects)
        .filter(models.Projects.project_id == project_id)
        .first()
    )
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    unique_member_ids = list(dict.fromkeys(payload.member_ids))
    if unique_member_ids:
        existing_ids = {
            uid
            for (uid,) in db.query(models.User.user_id)
            .filter(models.User.user_id.in_(unique_member_ids))
            .all()
        }
        missing = [uid for uid in unique_member_ids if uid not in existing_ids]
        if missing:
            raise HTTPException(status_code=400, detail="One or more selected users do not exist")

    db.query(models.UserProjectMapping).filter(
        models.UserProjectMapping.project_id == project_id
    ).delete()

    for member_id in unique_member_ids:
        db.add(models.UserProjectMapping(user_id=member_id, project_id=project_id))

    db.commit()
    return _serialize_project(db, project)

@router.delete("/projects/{project_id}")
def delete_project(project_id : int , db:Session = Depends(get_db)):
    project = (db.query(models.Projects).filter(models.Projects.project_id == project_id).first())

    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    db.delete(project)
    db.commit()

    return {"message":"deleted"}


@router.delete("/{user_id}")
def delete_user( user_id : int , db:Session = Depends(get_db)):
    db_user= db.query(models.User).filter(models.User.user_id == user_id).first()

    if not db_user:
        raise HTTPException(status_code =404, detail="User not found")
    db.delete(db_user)
    db.commit()
    return {"message": "User deleted successfully"}


@router.post("/login", response_model=schemas.UserResponse)
def login(user: schemas.UserLogin, db: Session = Depends(get_db)):
    db_user = db.query(models.User).filter(
        models.User.email == user.email
    ).first()

    if not db_user or not verify_password(user.password, db_user.password_hash):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    return db_user

@router.post("/projects", response_model=schemas.ProjectResponse)
def create_project(project: schemas.ProjectCreate, db: Session = Depends(get_db)):
    
    new_project = models.Projects(
        
        project_name=project.project_name,
        project_lead= project.project_lead,
        
    )

    db.add(new_project)
    db.commit()
    db.refresh(new_project)

    for member_id in dict.fromkeys(project.member_ids):
        mapping = models.UserProjectMapping( user_id = member_id , project_id= new_project.project_id)
        db.add(mapping)
    db.commit()
    return _serialize_project(db, new_project)
