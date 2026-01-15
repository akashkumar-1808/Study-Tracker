from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
import jwt
from databases import Database
import sqlalchemy
from sqlalchemy import Table, Column, String, Integer, Float, DateTime, ForeignKey, Boolean, MetaData, Text

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

DATABASE_URL = "sqlite+aiosqlite:///./habits.db"
database = Database(DATABASE_URL)
metadata = MetaData()

# Define tables
users_table = Table(
    "users",
    metadata,
    Column("id", String, primary_key=True),
    Column("username", String, unique=True, nullable=False),
    Column("password_hash", String, nullable=False),
    Column("created_at", DateTime, default=datetime.now(timezone.utc)),
)

habits_table = Table(
    "habits",
    metadata,
    Column("id", String, primary_key=True),
    Column("user_id", String, ForeignKey("users.id"), nullable=False),
    Column("title", String, nullable=False),
    Column("type", String, nullable=False),
    Column("subject", String, nullable=True),
    Column("frequency", String, nullable=False),
    Column("status", String, nullable=False),
    Column("progress", Float, default=0.0),
    Column("notes", Text, nullable=True),
    Column("created_at", DateTime, default=datetime.now(timezone.utc)),
    Column("updated_at", DateTime, default=datetime.now(timezone.utc)),
)

checkins_table = Table(
    "checkins",
    metadata,
    Column("id", String, primary_key=True),
    Column("habit_id", String, ForeignKey("habits.id"), nullable=False),
    Column("user_id", String, ForeignKey("users.id"), nullable=False),
    Column("date", String, nullable=False),
    Column("completed", Boolean, default=False),
    Column("created_at", DateTime, default=datetime.now(timezone.utc)),
)

engine = sqlalchemy.create_engine(DATABASE_URL.replace("+aiosqlite", ""))
metadata.create_all(engine)

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

SECRET_KEY = os.environ.get("JWT_SECRET", "your-secret-key-change-in-production")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_DAYS = 30

app = FastAPI()
api_router = APIRouter(prefix="/api")

# Pydantic Models
class UserRegister(BaseModel):
    username: str
    password: str

class UserLogin(BaseModel):
    username: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    username: str

class HabitCreate(BaseModel):
    title: str
    type: str
    subject: Optional[str] = None
    frequency: str
    status: str = "Not Started"
    progress: float = 0.0
    notes: Optional[str] = None

class HabitUpdate(BaseModel):
    title: Optional[str] = None
    type: Optional[str] = None
    subject: Optional[str] = None
    frequency: Optional[str] = None
    status: Optional[str] = None
    progress: Optional[float] = None
    notes: Optional[str] = None

class Habit(BaseModel):
    id: str
    user_id: str
    title: str
    type: str
    subject: Optional[str]
    frequency: str
    status: str
    progress: float
    notes: Optional[str]
    created_at: datetime
    updated_at: datetime
    current_streak: int = 0
    best_streak: int = 0

class CheckInCreate(BaseModel):
    completed: bool = True

class DashboardStats(BaseModel):
    today_tasks: List[Habit]
    total_habits: int
    completed_today: int
    completion_percentage: float
    weekly_completion: List[dict]

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(days=ACCESS_TOKEN_EXPIRE_DAYS)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise HTTPException(status_code=401, detail="Invalid authentication credentials")
        return username
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token has expired")
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Could not validate credentials")

@app.on_event("startup")
async def startup():
    await database.connect()

@app.on_event("shutdown")
async def shutdown():
    await database.disconnect()

@api_router.post("/auth/register", response_model=Token)
async def register(user: UserRegister):
    query = users_table.select().where(users_table.c.username == user.username)
    existing_user = await database.fetch_one(query)
    if existing_user:
        raise HTTPException(status_code=400, detail="Username already exists")
    
    user_id = str(uuid.uuid4())
    password_hash = pwd_context.hash(user.password)
    
    query = users_table.insert().values(
        id=user_id,
        username=user.username,
        password_hash=password_hash,
        created_at=datetime.now(timezone.utc)
    )
    await database.execute(query)
    
    access_token = create_access_token(data={"sub": user.username})
    return {"access_token": access_token, "token_type": "bearer", "username": user.username}

@api_router.post("/auth/login", response_model=Token)
async def login(user: UserLogin):
    query = users_table.select().where(users_table.c.username == user.username)
    db_user = await database.fetch_one(query)
    
    if not db_user or not pwd_context.verify(user.password, db_user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid username or password")
    
    access_token = create_access_token(data={"sub": user.username})
    return {"access_token": access_token, "token_type": "bearer", "username": user.username}

async def get_user_id(username: str) -> str:
    query = users_table.select().where(users_table.c.username == username)
    user = await database.fetch_one(query)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user.id

async def calculate_streak(habit_id: str, user_id: str):
    query = checkins_table.select().where(
        (checkins_table.c.habit_id == habit_id) & 
        (checkins_table.c.user_id == user_id) &
        (checkins_table.c.completed == True)
    ).order_by(checkins_table.c.date.desc())
    
    checkins = await database.fetch_all(query)
    
    if not checkins:
        return 0, 0
    
    current_streak = 0
    best_streak = 0
    temp_streak = 0
    
    dates = [datetime.fromisoformat(c.date).date() for c in checkins]
    dates.sort(reverse=True)
    
    today = datetime.now(timezone.utc).date()
    
    for i, date in enumerate(dates):
        if i == 0:
            if date == today or date == today - timedelta(days=1):
                temp_streak = 1
            else:
                break
        else:
            if dates[i-1] - date == timedelta(days=1):
                temp_streak += 1
            else:
                if temp_streak > best_streak:
                    best_streak = temp_streak
                temp_streak = 1
    
    current_streak = temp_streak if dates and (dates[0] == today or dates[0] == today - timedelta(days=1)) else 0
    best_streak = max(best_streak, temp_streak)
    
    return current_streak, best_streak

@api_router.post("/habits", response_model=Habit)
async def create_habit(habit: HabitCreate, username: str = Depends(get_current_user)):
    user_id = await get_user_id(username)
    habit_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    
    query = habits_table.insert().values(
        id=habit_id,
        user_id=user_id,
        title=habit.title,
        type=habit.type,
        subject=habit.subject,
        frequency=habit.frequency,
        status=habit.status,
        progress=habit.progress,
        notes=habit.notes,
        created_at=now,
        updated_at=now
    )
    await database.execute(query)
    
    return {**habit.model_dump(), "id": habit_id, "user_id": user_id, "created_at": now, "updated_at": now, "current_streak": 0, "best_streak": 0}

@api_router.get("/habits", response_model=List[Habit])
async def get_habits(username: str = Depends(get_current_user)):
    user_id = await get_user_id(username)
    query = habits_table.select().where(habits_table.c.user_id == user_id).order_by(habits_table.c.created_at.desc())
    habits = await database.fetch_all(query)
    
    result = []
    for habit in habits:
        current_streak, best_streak = await calculate_streak(habit.id, user_id)
        result.append({
            **dict(habit),
            "current_streak": current_streak,
            "best_streak": best_streak
        })
    
    return result

@api_router.get("/habits/{habit_id}", response_model=Habit)
async def get_habit(habit_id: str, username: str = Depends(get_current_user)):
    user_id = await get_user_id(username)
    query = habits_table.select().where((habits_table.c.id == habit_id) & (habits_table.c.user_id == user_id))
    habit = await database.fetch_one(query)
    
    if not habit:
        raise HTTPException(status_code=404, detail="Habit not found")
    
    current_streak, best_streak = await calculate_streak(habit_id, user_id)
    return {**dict(habit), "current_streak": current_streak, "best_streak": best_streak}

@api_router.put("/habits/{habit_id}", response_model=Habit)
async def update_habit(habit_id: str, habit_update: HabitUpdate, username: str = Depends(get_current_user)):
    user_id = await get_user_id(username)
    
    query = habits_table.select().where((habits_table.c.id == habit_id) & (habits_table.c.user_id == user_id))
    existing_habit = await database.fetch_one(query)
    
    if not existing_habit:
        raise HTTPException(status_code=404, detail="Habit not found")
    
    update_data = {k: v for k, v in habit_update.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc)
    
    query = habits_table.update().where(habits_table.c.id == habit_id).values(**update_data)
    await database.execute(query)
    
    query = habits_table.select().where(habits_table.c.id == habit_id)
    updated_habit = await database.fetch_one(query)
    
    current_streak, best_streak = await calculate_streak(habit_id, user_id)
    return {**dict(updated_habit), "current_streak": current_streak, "best_streak": best_streak}

@api_router.delete("/habits/{habit_id}")
async def delete_habit(habit_id: str, username: str = Depends(get_current_user)):
    user_id = await get_user_id(username)
    
    query = habits_table.select().where((habits_table.c.id == habit_id) & (habits_table.c.user_id == user_id))
    habit = await database.fetch_one(query)
    
    if not habit:
        raise HTTPException(status_code=404, detail="Habit not found")
    
    await database.execute(checkins_table.delete().where(checkins_table.c.habit_id == habit_id))
    await database.execute(habits_table.delete().where(habits_table.c.id == habit_id))
    
    return {"message": "Habit deleted successfully"}

@api_router.post("/habits/{habit_id}/checkin")
async def checkin_habit(habit_id: str, checkin: CheckInCreate, username: str = Depends(get_current_user)):
    user_id = await get_user_id(username)
    
    query = habits_table.select().where((habits_table.c.id == habit_id) & (habits_table.c.user_id == user_id))
    habit = await database.fetch_one(query)
    
    if not habit:
        raise HTTPException(status_code=404, detail="Habit not found")
    
    today = datetime.now(timezone.utc).date().isoformat()
    
    query = checkins_table.select().where(
        (checkins_table.c.habit_id == habit_id) & 
        (checkins_table.c.user_id == user_id) &
        (checkins_table.c.date == today)
    )
    existing_checkin = await database.fetch_one(query)
    
    if existing_checkin:
        query = checkins_table.update().where(checkins_table.c.id == existing_checkin.id).values(completed=checkin.completed)
        await database.execute(query)
    else:
        checkin_id = str(uuid.uuid4())
        query = checkins_table.insert().values(
            id=checkin_id,
            habit_id=habit_id,
            user_id=user_id,
            date=today,
            completed=checkin.completed,
            created_at=datetime.now(timezone.utc)
        )
        await database.execute(query)
    
    return {"message": "Check-in recorded successfully"}

@api_router.get("/dashboard/stats", response_model=DashboardStats)
async def get_dashboard_stats(username: str = Depends(get_current_user)):
    user_id = await get_user_id(username)
    
    query = habits_table.select().where(habits_table.c.user_id == user_id)
    all_habits = await database.fetch_all(query)
    
    today = datetime.now(timezone.utc).date().isoformat()
    
    query = checkins_table.select().where(
        (checkins_table.c.user_id == user_id) &
        (checkins_table.c.date == today) &
        (checkins_table.c.completed == True)
    )
    completed_today_checkins = await database.fetch_all(query)
    
    today_tasks = []
    for habit in all_habits:
        current_streak, best_streak = await calculate_streak(habit.id, user_id)
        today_tasks.append({
            **dict(habit),
            "current_streak": current_streak,
            "best_streak": best_streak
        })
    
    total_habits = len(all_habits)
    completed_today = len(completed_today_checkins)
    completion_percentage = (completed_today / total_habits * 100) if total_habits > 0 else 0
    
    weekly_completion = []
    for i in range(7):
        date = (datetime.now(timezone.utc).date() - timedelta(days=6-i)).isoformat()
        query = checkins_table.select().where(
            (checkins_table.c.user_id == user_id) &
            (checkins_table.c.date == date) &
            (checkins_table.c.completed == True)
        )
        day_checkins = await database.fetch_all(query)
        weekly_completion.append({
            "date": date,
            "completed": len(day_checkins)
        })
    
    return {
        "today_tasks": today_tasks,
        "total_habits": total_habits,
        "completed_today": completed_today,
        "completion_percentage": round(completion_percentage, 1),
        "weekly_completion": weekly_completion
    }

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)