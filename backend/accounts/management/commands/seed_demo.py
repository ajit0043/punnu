import os

from django.core.management.base import BaseCommand
from django.db import transaction

from accounts.models import User


class Command(BaseCommand):
    help = "Ensure a single super admin exists. Does not load sample records."

    @transaction.atomic
    def handle(self, *args, **options):
        email = os.environ.get("ADMIN_EMAIL", "admin@atspmp.com").lower()
        password = os.environ.get("ADMIN_PASSWORD", "Admin@12345")
        first_name = os.environ.get("ADMIN_FIRST_NAME", "Admin")
        last_name = os.environ.get("ADMIN_LAST_NAME", "")
        user, created = User.objects.get_or_create(
            email=email,
            defaults={
                "first_name": first_name,
                "last_name": last_name,
                "role": User.Role.ADMIN,
                "title": "Super Admin",
                "is_staff": True,
                "is_superuser": True,
            },
        )
        if created:
            user.set_password(password)
            user.save()
            self.stdout.write(self.style.SUCCESS(f"Created super admin {email}"))
        else:
            user.role = User.Role.ADMIN
            user.is_staff = True
            user.is_superuser = True
            user.save(update_fields=["role", "is_staff", "is_superuser"])
            self.stdout.write(f"Super admin ready: {email}")
