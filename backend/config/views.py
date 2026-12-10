from django.db.models import Count
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from accounts.models import User
from ats.models import Application, Candidate, Job
from ats.serializers import ApplicationSerializer
from pmp.models import Project, Task
from pmp.serializers import TaskSerializer


def _choices(enum):
    return [{"value": value, "label": label} for value, label in enum.choices]


@api_view(["GET"])
@permission_classes([AllowAny])
def health(request):
    return Response({"status": "ok", "service": "project-hub"})


@api_view(["GET"])
@permission_classes([AllowAny])
def meta(request):
    return Response(
        {
            "roles": _choices(User.Role),
            "job_status": _choices(Job.Status),
            "employment_types": _choices(Job.EmploymentType),
            "sources": _choices(Candidate.Source),
            "stages": _choices(Application.Stage),
            "project_status": _choices(Project.Status),
            "task_status": _choices(Task.Status),
            "priorities": _choices(Task.Priority),
        }
    )


@api_view(["GET"])
def dashboard(request):
    pipeline = {value: 0 for value, _label in Application.Stage.choices}
    for row in Application.objects.values("stage").annotate(total=Count("id")):
        pipeline[row["stage"]] = row["total"]

    recent = Application.objects.select_related("job", "candidate")[:6]
    my_tasks = (
        Task.objects.select_related("project", "assignee")
        .filter(assignee=request.user)
        .exclude(status=Task.Status.DONE)[:6]
    )
    return Response(
        {
            "jobs_open": Job.objects.filter(status=Job.Status.OPEN).count(),
            "jobs_total": Job.objects.count(),
            "candidates": Candidate.objects.count(),
            "applications_active": Application.objects.exclude(
                stage__in=[Application.Stage.HIRED, Application.Stage.REJECTED]
            ).count(),
            "projects_active": Project.objects.filter(status=Project.Status.ACTIVE).count(),
            "projects_total": Project.objects.count(),
            "tasks_open": Task.objects.exclude(status=Task.Status.DONE).count(),
            "tasks_mine": Task.objects.filter(assignee=request.user).exclude(status=Task.Status.DONE).count(),
            "pipeline": pipeline,
            "recent_applications": ApplicationSerializer(recent, many=True).data,
            "my_tasks": TaskSerializer(my_tasks, many=True).data,
        }
    )
