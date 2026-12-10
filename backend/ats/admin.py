from django.contrib import admin

from .models import Application, Candidate, Job


@admin.register(Job)
class JobAdmin(admin.ModelAdmin):
    list_display = ("title", "department", "location", "status", "openings", "employment_type")
    list_filter = ("status", "department", "employment_type")
    search_fields = ("title", "department", "location")


@admin.register(Candidate)
class CandidateAdmin(admin.ModelAdmin):
    list_display = ("first_name", "last_name", "email", "source", "location")
    list_filter = ("source",)
    search_fields = ("first_name", "last_name", "email", "skills")


@admin.register(Application)
class ApplicationAdmin(admin.ModelAdmin):
    list_display = ("candidate", "job", "stage", "updated_at")
    list_filter = ("stage",)
    search_fields = ("candidate__first_name", "candidate__last_name", "job__title")
