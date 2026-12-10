from rest_framework.response import Response
from rest_framework.views import APIView

from .models import HubDocument
from .store import HubPermissionError, apply_patch, build_state, is_seeded, replace_state


class HubStateView(APIView):
    """The workspace the web app reads and writes. Every page uses this payload."""

    def get(self, request):
        if not is_seeded():
            return Response({"seeded": False, "state": None})
        return Response({"seeded": True, "state": build_state()})

    def put(self, request):
        if is_seeded():
            return Response({"detail": "Workspace is already loaded."}, status=409)
        if getattr(request.user, "role", "") != "admin":
            return Response({"detail": "Only a super admin can load the workspace."}, status=403)
        if not isinstance(request.data, dict) or not request.data.get("settings"):
            return Response({"detail": "Expected the workspace payload."}, status=400)
        replace_state(request.data)
        return Response({"seeded": True, "state": build_state()})

    def patch(self, request):
        if not is_seeded():
            return Response({"detail": "Workspace is not loaded."}, status=409)
        try:
            apply_patch(request.user, request.data)
        except HubPermissionError as exc:
            return Response({"detail": str(exc)}, status=403)
        return Response({"ok": True})


class HubCollectionsView(APIView):
    """Names of the collections currently stored, for admin checks."""

    def get(self, request):
        names = HubDocument.objects.order_by("key").values_list("key", flat=True)
        from .models import HubRecord

        collections = HubRecord.objects.order_by("collection").values_list("collection", flat=True).distinct()
        return Response({"documents": list(names), "collections": list(collections)})
