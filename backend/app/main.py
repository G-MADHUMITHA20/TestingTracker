from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import inspect, text
from app.database import engine, Base
from app import models

from app.routes import requests
from app.routes import users
app = FastAPI()

Base.metadata.create_all(bind=engine)


def ensure_schema_columns():
    insp = inspect(engine)
    if "testing_requests" in insp.get_table_names():
        cols = {c["name"] for c in insp.get_columns("testing_requests")}
        if "project_id" not in cols:
            with engine.begin() as conn:
                conn.execute(
                    text(
                        "ALTER TABLE testing_requests "
                        "ADD COLUMN project_id INTEGER REFERENCES projects(project_id)"
                    )
                )


ensure_schema_columns()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(users.router)
app.include_router(requests.router)

@app.get("/")
def root():
    return {"message":"FastAPI Backend Running"}