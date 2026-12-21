# backend/app/schemas.py
from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class ProjectCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    description: str = Field(default="", max_length=2000)


class TaskCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=160)
    status: str = Field(default="todo", pattern="^(todo|in_progress|done)$")
    assignee_id: str | None = Field(default=None, max_length=80)


class TaskOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    project_id: int
    title: str
    status: str
    assignee_id: str | None
    version: int
    created_at: datetime


class FileOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    project_id: int
    original_name: str
    content_type: str
    size_bytes: int
    uploaded_at: datetime


class ProjectOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    description: str
    owner_id: str
    created_at: datetime


class ProjectDetailOut(ProjectOut):
    tasks: list[TaskOut] = []
    files: list[FileOut] = []
