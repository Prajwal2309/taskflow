from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import Task, TaskPriority, TaskStatus, User
from app.schemas import TaskCreate, TaskOut, TaskPage, TaskStats, TaskUpdate
from app.security import get_current_user

router = APIRouter(prefix="/api/tasks", tags=["tasks"])


async def _get_owned_task(task_id: int, user: User, db: AsyncSession) -> Task:
    """Load a task, returning 404 if it doesn't exist or belongs to someone else."""
    task = await db.scalar(select(Task).where(Task.id == task_id, Task.owner_id == user.id))
    if task is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Task not found")
    return task


@router.get("", response_model=TaskPage)
async def list_tasks(
    status_: TaskStatus | None = Query(default=None, alias="status"),
    priority: TaskPriority | None = None,
    search: str | None = Query(default=None, max_length=100),
    sort: str = Query(default="-created_at", pattern="^-?(created_at|due_date|priority|title)$"),
    page: int = Query(default=1, ge=1),
    size: int = Query(default=20, ge=1, le=100),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    filters = [Task.owner_id == user.id]
    if status_:
        filters.append(Task.status == status_)
    if priority:
        filters.append(Task.priority == priority)
    if search:
        like = f"%{search.strip()}%"
        filters.append(or_(Task.title.ilike(like), Task.description.ilike(like)))

    total = await db.scalar(select(func.count()).select_from(Task).where(*filters))

    column = getattr(Task, sort.lstrip("-"))
    order = column.desc() if sort.startswith("-") else column.asc()
    rows = await db.scalars(
        select(Task).where(*filters).order_by(order, Task.id.desc()).offset((page - 1) * size).limit(size)
    )
    return TaskPage(items=list(rows), total=total or 0, page=page, size=size)


@router.get("/stats", response_model=TaskStats)
async def task_stats(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    rows = await db.execute(
        select(Task.status, func.count()).where(Task.owner_id == user.id).group_by(Task.status)
    )
    counts = {s: c for s, c in rows.all()}
    overdue = await db.scalar(
        select(func.count())
        .select_from(Task)
        .where(Task.owner_id == user.id, Task.status != TaskStatus.done, Task.due_date < date.today())
    )
    return TaskStats(
        total=sum(counts.values()),
        todo=counts.get(TaskStatus.todo, 0),
        in_progress=counts.get(TaskStatus.in_progress, 0),
        done=counts.get(TaskStatus.done, 0),
        overdue=overdue or 0,
    )


@router.post("", response_model=TaskOut, status_code=status.HTTP_201_CREATED)
async def create_task(data: TaskCreate, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    task = Task(**data.model_dump(), owner_id=user.id)
    db.add(task)
    await db.commit()
    await db.refresh(task)
    return task


@router.get("/{task_id}", response_model=TaskOut)
async def get_task(task_id: int, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    return await _get_owned_task(task_id, user, db)


@router.patch("/{task_id}", response_model=TaskOut)
async def update_task(
    task_id: int,
    data: TaskUpdate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    task = await _get_owned_task(task_id, user, db)
    for field, value in data.model_dump(exclude_unset=True).items():
        if field in {"title", "status", "priority"} and value is None:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, f"'{field}' cannot be null")
        setattr(task, field, value)
    await db.commit()
    await db.refresh(task)
    return task


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_task(task_id: int, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    task = await _get_owned_task(task_id, user, db)
    await db.delete(task)
    await db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
