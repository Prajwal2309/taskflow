async def test_register_returns_user_without_password(client):
    res = await client.post(
        "/api/auth/register",
        json={"email": "Bob@Example.com", "full_name": "Bob", "password": "password123"},
    )
    assert res.status_code == 201
    body = res.json()
    assert body["email"] == "bob@example.com"
    assert "password" not in body and "hashed_password" not in body


async def test_register_duplicate_email_conflicts(client):
    payload = {"email": "bob@example.com", "full_name": "Bob", "password": "password123"}
    await client.post("/api/auth/register", json=payload)
    res = await client.post("/api/auth/register", json=payload)
    assert res.status_code == 409


async def test_register_validates_input(client):
    res = await client.post(
        "/api/auth/register",
        json={"email": "not-an-email", "full_name": "", "password": "short"},
    )
    assert res.status_code == 422


async def test_login_and_me(client, auth_headers):
    res = await client.get("/api/auth/me", headers=auth_headers)
    assert res.status_code == 200
    assert res.json()["email"] == "alice@example.com"


async def test_login_wrong_password(client):
    await client.post(
        "/api/auth/register",
        json={"email": "bob@example.com", "full_name": "Bob", "password": "password123"},
    )
    res = await client.post("/api/auth/login", data={"username": "bob@example.com", "password": "wrong-pass"})
    assert res.status_code == 401


async def test_protected_route_requires_token(client):
    assert (await client.get("/api/auth/me")).status_code == 401
    bad = {"Authorization": "Bearer not-a-real-token"}
    assert (await client.get("/api/tasks", headers=bad)).status_code == 401
