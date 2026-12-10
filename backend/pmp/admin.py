from django.contrib import admin

from .models import Project, Task


class ProjectAdmin(admin.ModelAdmin):
    list_display = ("code", "name", "status", "owner", "start_date", "end_date")
    list_filter = ("status",)
    search_fields = ("name", "code")


class TaskAdmin(admin.ModelAdmin):
    list_display = ("title", "project", "status", "priority", "assignee", "due_date")
    list_filter = ("status", "priority")
    search_fields = ("title", "project__name", "project__code")


admin.site.register(Project, ProjectAdmin)
admin.site.register(Task, TaskAdmin)
