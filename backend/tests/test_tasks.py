from datetime import date, timedelta

from tests.conftest import register_and_login


async def create(client, headers, **fields):
    payload = {"title": "Task", **fields}
    res = await client.post("/api/tasks", json=payload, headers=headers)
    assert res.status_code == 201, res.text
    return res.json()


async def test_create_and_get_task(client, auth_headers):
    task = await create(client, auth_headers, title="Write tests", priority="high")
    assert task["status"] == "todo"
    assert task["priority"] == "high"

    res = await client.get(f"/api/tasks/{task['id']}", headers=auth_headers)
    assert res.status_code == 200
    assert res.json()["title"] == "Write tests"


async def test_create_validates_title(client, auth_headers):
    res = await client.post("/api/tasks", json={"title": ""}, headers=auth_headers)
    assert res.status_code == 422


async def test_update_task_partially(client, auth_headers):
    task = await create(client, auth_headers, title="Old", description="keep me")
    res = await client.patch(f"/api/tasks/{task['id']}", json={"status": "done"}, headers=auth_headers)
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "done"
    assert body["title"] == "Old"
    assert body["description"] == "keep me"


async def test_update_rejects_null_required_field(client, auth_headers):
    task = await create(client, auth_headers)
    res = await client.patch(f"/api/tasks/{task['id']}", json={"title": None}, headers=auth_headers)
    assert res.status_code == 422


async def test_delete_task(client, auth_headers):
    task = await create(client, auth_headers)
    assert (await client.delete(f"/api/tasks/{task['id']}", headers=auth_headers)).status_code == 204
    assert (await client.get(f"/api/tasks/{task['id']}", headers=auth_headers)).status_code == 404


async def test_users_cannot_see_each_others_tasks(client, auth_headers):
    task = await create(client, auth_headers, title="Alice's task")
    other = await register_and_login(client, "eve@example.com")

    assert (await client.get(f"/api/tasks/{task['id']}", headers=other)).status_code == 404
    assert (await client.patch(f"/api/tasks/{task['id']}", json={"title": "x"}, headers=other)).status_code == 404
    assert (await client.delete(f"/api/tasks/{task['id']}", headers=other)).status_code == 404
    assert (await client.get("/api/tasks", headers=other)).json()["total"] == 0


async def test_list_filters_search_and_pagination(client, auth_headers):
    await create(client, auth_headers, title="Buy milk", status="done")
    await create(client, auth_headers, title="Fix login bug", priority="high")
    await create(client, auth_headers, title="Fix signup bug", description="email validation")

    res = await client.get("/api/tasks", params={"search": "fix"}, headers=auth_headers)
    assert res.json()["total"] == 2

    res = await client.get("/api/tasks", params={"status": "done"}, headers=auth_headers)
    assert [t["title"] for t in res.json()["items"]] == ["Buy milk"]

    res = await client.get("/api/tasks", params={"priority": "high"}, headers=auth_headers)
    assert [t["title"] for t in res.json()["items"]] == ["Fix login bug"]

    res = await client.get("/api/tasks", params={"size": 2, "page": 2}, headers=auth_headers)
    body = res.json()
    assert body["total"] == 3 and len(body["items"]) == 1


async def test_list_rejects_unknown_sort(client, auth_headers):
    res = await client.get("/api/tasks", params={"sort": "hashed_password"}, headers=auth_headers)
    assert res.status_code == 422


async def test_stats(client, auth_headers):
    yesterday = (date.today() - timedelta(days=1)).isoformat()
    await create(client, auth_headers, status="todo", due_date=yesterday)
    await create(client, auth_headers, status="in_progress")
    await create(client, auth_headers, status="done", due_date=yesterday)

    res = await client.get("/api/tasks/stats", headers=auth_headers)
    assert res.json() == {"total": 3, "todo": 1, "in_progress": 1, "done": 1, "overdue": 1}
