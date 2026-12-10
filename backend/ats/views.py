from django.db.models import Q
from rest_framework import viewsets

from .models import Application, Candidate, Job
from .serializers import ApplicationSerializer, CandidateSerializer, JobSerializer


class JobViewSet(viewsets.ModelViewSet):
    serializer_class = JobSerializer
    queryset = Job.objects.select_related("created_by")

    def get_queryset(self):
        qs = super().get_queryset()
        status = self.request.query_params.get("status")
        search = self.request.query_params.get("search")
        if status:
            qs = qs.filter(status=status)
        if search:
            qs = qs.filter(Q(title__icontains=search) | Q(department__icontains=search) | Q(location__icontains=search))
        return qs

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class CandidateViewSet(viewsets.ModelViewSet):
    serializer_class = CandidateSerializer
    queryset = Candidate.objects.select_related("created_by")

    def get_queryset(self):
        qs = super().get_queryset()
        source = self.request.query_params.get("source")
        search = self.request.query_params.get("search")
        if source:
            qs = qs.filter(source=source)
        if search:
            qs = qs.filter(
                Q(first_name__icontains=search)
                | Q(last_name__icontains=search)
                | Q(email__icontains=search)
                | Q(skills__icontains=search)
            )
        return qs

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class ApplicationViewSet(viewsets.ModelViewSet):
    serializer_class = ApplicationSerializer
    queryset = Application.objects.select_related("job", "candidate", "created_by")

    def get_queryset(self):
        qs = super().get_queryset()
        stage = self.request.query_params.get("stage")
        job = self.request.query_params.get("job")
        candidate = self.request.query_params.get("candidate")
        if stage:
            qs = qs.filter(stage=stage)
        if job:
            qs = qs.filter(job_id=job)
        if candidate:
            qs = qs.filter(candidate_id=candidate)
        return qs

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)
