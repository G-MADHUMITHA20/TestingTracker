from fastapi import APIRouter , Depends, HTTPException
from sqlalchemy.orm import Session
from app import models , schemas
from app.database import get_db
from app.auth import hash_password , verify_password

router = APIRouter( prefix="/users", tags=["Users"])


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

@router.get("/projects", response_model= list[schemas.ProjectResponse])
def get_projects(db:Session = Depends(get_db)):
    return db.query(models.Projects).order_by(models.Projects.project_id).all()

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

    for member_id in project.member_ids:
        mapping = models.UserProjectMapping( user_id = member_id , project_id= new_project.project_id)
        db.add(mapping)
    db.commit()
    return new_project
