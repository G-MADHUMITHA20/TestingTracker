from sqlalchemy import Column , Integer, String , Date, ForeignKey, DateTime
from datetime import datetime , UTC
from app.database import Base

class TestingRequest(Base):
    __tablename__ = "testing_requests"

    request_id = Column(Integer, primary_key = True , index = True)

    project_id = Column(Integer, ForeignKey("projects.project_id"), nullable=True)
    project_name = Column(String , nullable = False)
    project_lead = Column(String , nullable = False)
    email = Column(String , nullable = False)

    priority= Column(String , nullable = False)
    testing_type= Column(String , nullable = False)

    description= Column(String , nullable = False)
    deadline = Column(Date , nullable=False)
    status = Column(String , default="Pending")

    created_by = Column(Integer, ForeignKey("users.user_id"),nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(UTC))

    assigned_tester_id = Column(Integer, ForeignKey("users.user_id"), nullable=True)
    assigned_at = Column(DateTime(timezone=True), nullable=True)
    testing_results = Column(String, nullable=True)


class TestingAssignmentHistory(Base):
    __tablename__ = "testing_assignment_history"

    history_id = Column(Integer, primary_key=True, index=True)
    request_id = Column(
        Integer,
        ForeignKey("testing_requests.request_id", ondelete="CASCADE"),
        nullable=False,
    )
    previous_tester_id = Column(Integer, ForeignKey("users.user_id"), nullable=True)
    new_tester_id = Column(Integer, ForeignKey("users.user_id"), nullable=False)
    assigned_by = Column(Integer, ForeignKey("users.user_id"), nullable=False)
    reason = Column(String, nullable=True)
    assigned_at = Column(DateTime(timezone=True), default=lambda: datetime.now(UTC))

class User(Base):
    __tablename__ = "users"

    user_id = Column(Integer, primary_key = True, index= True)
    name = Column(String , nullable = False)
    email = Column(String , nullable = False, unique=True)
    password_hash = Column(String , nullable = False)
    role = Column(String , default="user")

class Projects(Base):
    __tablename__ = "projects"

    project_id = Column(Integer, primary_key=True , index=True)
    project_name = Column(String , nullable=False)
    project_lead = Column(Integer, ForeignKey("users.user_id"), nullable=False)

class UserProjectMapping(Base):
    __tablename__ = "user_project_mapping"

    mapping_id= Column(Integer , primary_key=True , index= True)
    user_id= Column(Integer , ForeignKey("users.user_id",ondelete="CASCADE"), nullable=False)
    project_id= Column(Integer , ForeignKey("projects.project_id" ,ondelete="CASCADE"), nullable=False)