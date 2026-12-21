# backend/app/main.py
import os
import shutil
import uuid
from pathlib import Path
from fastapi import Depends, FastAPI, File, Header, HTTPException, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from . import models, schemas
from .database import Base, engine, get_db
from .logging_config import get_logger

logger = get_logger("pm.api")
UPLOAD_ROOT = Path(os.getenv("UPLOAD_DIR", "uploads"))
MAX_FILE_BYTES = 10 * 1024 * 1024  # 10 MB

Base.metadata.create_all(bind=engine)

app = FastAPI(title="PM System API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def current_user(x_user_id: str | None = Header(default=None)) -> str:
    if not x_user_id or not x_user_id.strip():
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing X-User-Id header",
        )
    return x_user_id.strip()


@app.post("/api/projects", response_model=schemas.ProjectOut, status_code=status.HTTP_201_CREATED)
def create_project(
    payload: schemas.ProjectCreate,
    user_id: str = Depends(current_user),
    db: Session = Depends(get_db),
):
    try:
        project = models.Project(
            name=payload.name.strip(),
            description=payload.description.strip(),
            owner_id=user_id,
        )
        db.add(project)
        db.commit()
        db.refresh(project)
        logger.info(
            "Project created",
            extra={"user_id": user_id, "project_id": project.id},
        )
        return project
    except Exception:
        db.rollback()
        logger.exception(
            "Failed to create project",
            extra={"user_id": user_id, "error_code": "PROJECT_CREATE_ERR"},
        )
        raise HTTPException(status_code=500, detail="Could not create project")


@app.post(
    "/api/projects/{project_id}/tasks",
    response_model=schemas.TaskOut,
    status_code=status.HTTP_201_CREATED,
)
def create_task(
    project_id: int,
    payload: schemas.TaskCreate,
    user_id: str = Depends(current_user),
    db: Session = Depends(get_db),
):
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    try:
        task = models.Task(
            project_id=project_id,
            title=payload.title.strip(),
            status=payload.status,
            assignee_id=payload.assignee_id or user_id,
        )
        db.add(task)
        db.commit()
        db.refresh(task)
        logger.info(
            "Task created",
            extra={"user_id": user_id, "project_id": project_id},
        )
        return task
    except Exception:
        db.rollback()
        logger.exception(
            "Failed to create task",
            extra={"user_id": user_id, "project_id": project_id, "error_code": "TASK_CREATE_ERR"},
        )
        raise HTTPException(status_code=500, detail="Could not create task")


@app.post(
    "/api/projects/{project_id}/files",
    response_model=schemas.FileOut,
    status_code=status.HTTP_201_CREATED,
)
async def upload_project_file(
    project_id: int,
    file: UploadFile = File(...),
    user_id: str = Depends(current_user),
    db: Session = Depends(get_db),
):
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    safe_name = Path(file.filename or "upload.bin").name
    ext = Path(safe_name).suffix
    stored_name = f"{uuid.uuid4().hex}{ext}"
    project_dir = UPLOAD_ROOT / str(project_id)
    project_dir.mkdir(parents=True, exist_ok=True)
    target_path = project_dir / stored_name

    written_bytes = 0
    try:
        with target_path.open("wb") as out_file:
            while chunk := await file.read(1024 * 1024):
                written_bytes += len(chunk)
                if written_bytes > MAX_FILE_BYTES:
                    raise HTTPException(status_code=413, detail="File exceeds 10 MB limit")
                out_file.write(chunk)

        record = models.ProjectFile(
            project_id=project_id,
            original_name=safe_name,
            stored_path=str(target_path),
            content_type=file.content_type or "application/octet-stream",
            size_bytes=written_bytes,
        )
        db.add(record)
        db.commit()
        db.refresh(record)
        logger.info(
            "File uploaded",
            extra={"user_id": user_id, "project_id": project_id},
        )
        return record
    except HTTPException:
        db.rollback()
        if target_path.exists():
            target_path.unlink(missing_ok=True)
        raise
    except Exception:
        db.rollback()
        if target_path.exists():
            shutil.rmtree(target_path, ignore_errors=True)
        logger.exception(
            "File upload failed",
            extra={"user_id": user_id, "project_id": project_id, "error_code": "FILE_UPLOAD_ERR"},
        )
        raise HTTPException(status_code=500, detail="Could not upload file")


@app.get("/api/projects/{project_id}", response_model=schemas.ProjectDetailOut)
def get_project_details(
    project_id: int,
    user_id: str = Depends(current_user),
    db: Session = Depends(get_db),
):
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        logger.warning(
            "Project not found on fetch",
            extra={"user_id": user_id, "project_id": project_id, "error_code": "PROJECT_NOT_FOUND"},
        )
        raise HTTPException(status_code=404, detail="Project not found")
    return project



# Create project, Tasks under project, upload files and get project