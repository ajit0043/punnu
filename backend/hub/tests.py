from django.test import override_settings
from rest_framework.test import APITestCase

from accounts.models import User
from hub.models import HubRecord


@override_settings(PASSWORD_HASHERS=["django.contrib.auth.hashers.MD5PasswordHasher"])
class HubApiTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            email="admin@atspmp.com",
            password="Admin@12345",
            first_name="Ajit",
            last_name="Singh",
            role=User.Role.ADMIN,
        )
        self.client.force_authenticate(self.admin)

    def _load(self, **extra):
        payload = {
            "settings": {"platformName": "Project Hub"},
            "access": {"roleByEmail": {}, "matrix": {}},
            "tenants": [{"id": "t1", "name": "Elsatech", "ownerId": "t1", "status": "active"}],
            "workTasks": [{"id": "task-1", "title": "Pour footing", "ownerId": "t1", "status": "open"}],
            "workspaceTenantId": "t1",
        }
        payload.update(extra)
        response = self.client.put("/api/hub/state/", payload, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        return response

    def test_state_requires_auth(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get("/api/hub/state/").status_code, 401)

    def test_round_trip_and_reload(self):
        self._load()
        renamed = self.client.patch(
            "/api/hub/state/",
            {"tenants": [{"id": "t1", "name": "Elsatech Real Estate", "ownerId": "t1", "status": "active"}]},
            format="json",
        )
        self.assertEqual(renamed.status_code, 200, renamed.data)
        again = self.client.get("/api/hub/state/")
        self.assertEqual(again.data["state"]["tenants"][0]["name"], "Elsatech Real Estate")
        self.assertEqual(HubRecord.objects.filter(collection="workTasks").count(), 1)

    def test_team_member_cannot_change_tenants_but_can_save_tasks(self):
        self._load()
        member = User.objects.create_user(
            email="member@atspmp.com",
            password="Member@12345",
            role=User.Role.MEMBER,
        )
        self.client.force_authenticate(member)
        denied = self.client.patch(
            "/api/hub/state/",
            {"tenants": [{"id": "t1", "name": "Hijacked", "status": "active"}]},
            format="json",
        )
        self.assertEqual(denied.status_code, 403)
        saved = self.client.patch(
            "/api/hub/state/",
            {
                "workTasks": [{"id": "task-1", "title": "Pour footing", "status": "done"}, {"id": "task-2", "title": "New task", "status": "open"}],
                "audit": [{"id": "x", "action": "should not stick"}],
            },
            format="json",
        )
        self.assertEqual(saved.status_code, 200, saved.data)
        state = self.client.get("/api/hub/state/").data["state"]
        self.assertEqual(state["tenants"][0]["name"], "Elsatech")
        self.assertEqual(len(state["workTasks"]), 2)
