from django.db.models import Count, Q
from rest_framework import viewsets

from .models import Project, Task
from .serializers import ProjectDetailSerializer, ProjectSerializer, TaskSerializer


class ProjectViewSet(viewsets.ModelViewSet):
    queryset = Project.objects.select_related("owner", "created_by").annotate(
        task_count=Count("tasks", distinct=True),
        done_count=Count("tasks", filter=Q(tasks__status=Task.Status.DONE), distinct=True),
    )

    def get_serializer_class(self):
        if self.action in {"retrieve", "update", "partial_update"}:
            return ProjectDetailSerializer
        return ProjectSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        status = self.request.query_params.get("status")
        search = self.request.query_params.get("search")
        if status:
            qs = qs.filter(status=status)
        if search:
            qs = qs.filter(Q(name__icontains=search) | Q(code__icontains=search))
        return qs

    def perform_create(self, serializer):
        extra = {"created_by": self.request.user}
        if "owner" not in serializer.validated_data:
            extra["owner"] = self.request.user
        serializer.save(**extra)


class TaskViewSet(viewsets.ModelViewSet):
    serializer_class = TaskSerializer
    queryset = Task.objects.select_related("project", "assignee", "created_by")

    def get_queryset(self):
        qs = super().get_queryset()
        project = self.request.query_params.get("project")
        status = self.request.query_params.get("status")
        assignee = self.request.query_params.get("assignee")
        if project:
            qs = qs.filter(project_id=project)
        if status:
            qs = qs.filter(status=status)
        if assignee == "me":
            qs = qs.filter(assignee=self.request.user)
        elif assignee:
            qs = qs.filter(assignee_id=assignee)
        return qs

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)
