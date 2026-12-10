from django.contrib import admin
from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from accounts.views import MeView, RegisterView, UserViewSet
from ats.views import ApplicationViewSet, CandidateViewSet, JobViewSet
from config.views import dashboard, health, meta
from hub.views import HubCollectionsView, HubStateView
from pmp.views import ProjectViewSet, TaskViewSet

admin.site.site_header = "Project Hub"
admin.site.site_title = "Project Hub"
admin.site.index_title = "Project Hub"

router = DefaultRouter()
router.register("users", UserViewSet, basename="user")
router.register("jobs", JobViewSet, basename="job")
router.register("candidates", CandidateViewSet, basename="candidate")
router.register("applications", ApplicationViewSet, basename="application")
router.register("projects", ProjectViewSet, basename="project")
router.register("tasks", TaskViewSet, basename="task")

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", health, name="health"),
    path("api/meta/", meta, name="meta"),
    path("api/dashboard/", dashboard, name="dashboard"),
    path("api/auth/login/", TokenObtainPairView.as_view(), name="login"),
    path("api/auth/refresh/", TokenRefreshView.as_view(), name="refresh"),
    path("api/auth/register/", RegisterView.as_view(), name="register"),
    path("api/auth/me/", MeView.as_view(), name="me"),
    path("api/hub/state/", HubStateView.as_view(), name="hub-state"),
    path("api/hub/collections/", HubCollectionsView.as_view(), name="hub-collections"),
    path("api/", include(router.urls)),
]
