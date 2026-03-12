import pytest
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker
from app.main import app
from app.core.dependencies import get_db
from app.db.session import Base

TEST_DATABASE_URL = "sqlite+aiosqlite:///:memory:"
test_engine      = create_async_engine(TEST_DATABASE_URL, echo=False)
TestSessionLocal = async_sessionmaker(test_engine, expire_on_commit=False)


async def override_get_db():
    async with TestSessionLocal() as session:
        yield session


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(autouse=True)
async def setup_db():
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


@pytest.fixture
async def client():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        yield ac


@pytest.mark.asyncio
async def test_register_success(client):
    resp = await client.post("/api/v1/auth/register", json={
        "email": "test@example.com", "password": "password123",
        "first_name": "Test", "last_name": "User",
    })
    assert resp.status_code == 201
    assert resp.json()["email"] == "test@example.com"
    assert "password_hash" not in resp.json()


@pytest.mark.asyncio
async def test_register_duplicate_email(client):
    payload = {"email": "dup@example.com", "password": "pass1234",
               "first_name": "A", "last_name": "B"}
    await client.post("/api/v1/auth/register", json=payload)
    resp = await client.post("/api/v1/auth/register", json=payload)
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_register_weak_password(client):
    resp = await client.post("/api/v1/auth/register", json={
        "email": "weak@example.com", "password": "short",
        "first_name": "A", "last_name": "B",
    })
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_login_success(client):
    await client.post("/api/v1/auth/register", json={
        "email": "login@example.com", "password": "password123",
        "first_name": "Login", "last_name": "User",
    })
    resp = await client.post("/api/v1/auth/login", json={
        "email": "login@example.com", "password": "password123",
    })
    assert resp.status_code == 200
    assert "access_token"  in resp.json()
    assert "refresh_token" in resp.json()


@pytest.mark.asyncio
async def test_login_wrong_password(client):
    await client.post("/api/v1/auth/register", json={
        "email": "wp@example.com", "password": "password123",
        "first_name": "A", "last_name": "B",
    })
    resp = await client.post("/api/v1/auth/login", json={
        "email": "wp@example.com", "password": "wrongpassword",
    })
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_get_me(client):
    await client.post("/api/v1/auth/register", json={
        "email": "me@example.com", "password": "password123",
        "first_name": "Me", "last_name": "User",
    })
    login = await client.post("/api/v1/auth/login", json={
        "email": "me@example.com", "password": "password123",
    })
    token = login.json()["access_token"]
    resp  = await client.get("/api/v1/auth/me",
                             headers={"Authorization": f"Bearer {token}"})
    assert resp.status_code == 200
    assert resp.json()["email"] == "me@example.com"