from django.contrib.auth import authenticate
from django.core.management import call_command
from django.test import TestCase, override_settings
from rest_framework.test import APITestCase

from accounts.models import User
from ats.models import Job


@override_settings(PASSWORD_HASHERS=["django.contrib.auth.hashers.MD5PasswordHasher"])
class ApiTests(APITestCase):
    def test_health_and_meta_are_public(self):
        health = self.client.get("/api/health/")
        meta = self.client.get("/api/meta/")
        self.assertEqual(health.status_code, 200)
        self.assertEqual(health.data["status"], "ok")
        self.assertEqual(meta.status_code, 200)
        self.assertIn("stages", meta.data)

    def test_jobs_require_auth(self):
        response = self.client.get("/api/jobs/")
        self.assertEqual(response.status_code, 401)

    def test_register_login_and_create_records(self):
        registered = self.client.post(
            "/api/auth/register/",
            {
                "email": "new.member@atspmp.com",
                "password": "Member@12345",
                "first_name": "New",
                "last_name": "Member",
                "title": "Coordinator",
            },
            format="json",
        )
        self.assertEqual(registered.status_code, 201, registered.data)
        self.assertEqual(registered.data["role"], "member")

        tokens = self.client.post(
            "/api/auth/login/",
            {"email": "new.member@atspmp.com", "password": "Member@12345"},
            format="json",
        )
        self.assertEqual(tokens.status_code, 200, tokens.data)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens.data['access']}")

        me = self.client.get("/api/auth/me/")
        self.assertEqual(me.status_code, 200)
        self.assertEqual(me.data["email"], "new.member@atspmp.com")

        job = self.client.post(
            "/api/jobs/",
            {
                "title": "Platform Engineer",
                "department": "Engineering",
                "location": "Remote",
                "employment_type": "full_time",
                "description": "Keep the platform healthy.",
                "status": "open",
                "openings": 1,
                "salary_min": 1000000,
                "salary_max": 1500000,
            },
            format="json",
        )
        self.assertEqual(job.status_code, 201, job.data)

        candidate = self.client.post(
            "/api/candidates/",
            {
                "first_name": "Isha",
                "last_name": "Roy",
                "email": "isha.roy@example.com",
                "source": "referral",
                "skills": "Django",
            },
            format="json",
        )
        self.assertEqual(candidate.status_code, 201, candidate.data)

        application = self.client.post(
            "/api/applications/",
            {"job": job.data["id"], "candidate": candidate.data["id"], "stage": "applied"},
            format="json",
        )
        self.assertEqual(application.status_code, 201, application.data)
        duplicate = self.client.post(
            "/api/applications/",
            {"job": job.data["id"], "candidate": candidate.data["id"], "stage": "screening"},
            format="json",
        )
        self.assertEqual(duplicate.status_code, 400)

        project = self.client.post(
            "/api/projects/",
            {"name": "Launch", "code": "lnch", "status": "active", "description": "First release"},
            format="json",
        )
        self.assertEqual(project.status_code, 201, project.data)
        self.assertEqual(project.data["code"], "LNCH")

        task = self.client.post(
            "/api/tasks/",
            {
                "project": project.data["id"],
                "title": "Write the checklist",
                "status": "todo",
                "priority": "high",
            },
            format="json",
        )
        self.assertEqual(task.status_code, 201, task.data)

        moved = self.client.patch(f"/api/applications/{application.data['id']}/", {"stage": "interview"}, format="json")
        self.assertEqual(moved.status_code, 200)
        self.assertEqual(moved.data["stage"], "interview")

        board = self.client.get("/api/dashboard/")
        self.assertEqual(board.status_code, 200)
        self.assertGreaterEqual(board.data["jobs_open"], 1)

    def test_seed_is_idempotent_and_admin_works(self):
        call_command("seed_demo")
        call_command("seed_demo")
        self.assertEqual(User.objects.filter(email="admin@atspmp.com").count(), 1)
        self.assertEqual(Job.objects.count(), 0)
        self.assertIsNotNone(authenticate(email="admin@atspmp.com", password="Admin@12345"))

        admin = User.objects.get(email="admin@atspmp.com")
        self.client.force_login(admin)
        page = self.client.get("/admin/accounts/user/")
        self.assertEqual(page.status_code, 200)

        tokens = self.client.post(
            "/api/auth/login/",
            {"email": "admin@atspmp.com", "password": "Admin@12345"},
            format="json",
        )
        self.assertEqual(tokens.status_code, 200, tokens.data)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens.data['access']}")
        dashboard = self.client.get("/api/dashboard/")
        self.assertEqual(dashboard.status_code, 200)
        self.assertEqual(dashboard.data["jobs_open"], 0)


class PasswordTests(TestCase):
    def test_bad_salary_range_is_rejected_by_model_constraint(self):
        job = Job(
            title="Bad range",
            department="Engineering",
            location="Remote",
            description="Nope",
            openings=1,
            salary_min=20,
            salary_max=10,
        )
        with self.assertRaises(Exception):
            job.save()
