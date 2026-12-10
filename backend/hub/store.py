from django.db import transaction

from .access import KEY_PERMISSION, SIDE_KEYS, access_change_allowed, allows, product_role
from .models import HubDocument, HubRecord


class HubPermissionError(PermissionError):
    pass


def _tenant_code(item):
    if not isinstance(item, dict):
        return ""
    for key in ("ownerId", "tenantId"):
        value = item.get(key)
        if isinstance(value, str) and value:
            return value[:40]
    return ""


def _label(item):
    if not isinstance(item, dict):
        return "", ""
    name = item.get("name") or item.get("title") or item.get("subject") or item.get("email") or ""
    status = item.get("status") or ""
    return str(name)[:200], str(status)[:40]


def replace_collection(collection, items):
    HubRecord.objects.filter(collection=collection).delete()
    rows = []
    seen = set()
    for index, item in enumerate(items):
        if isinstance(item, dict):
            item_id = str(item.get("id") or f"{index + 1}")[:70]
            data = item
        else:
            item_id = str(index + 1)
            data = {"value": item, "id": item_id}
        if item_id in seen:
            item_id = f"{item_id}-{index}"[:80]
        seen.add(item_id)
        name, status = _label(item if isinstance(item, dict) else {})
        rows.append(
            HubRecord(
                collection=collection,
                item_id=item_id,
                tenant_code=_tenant_code(item),
                name=name,
                status=status,
                data=data,
            )
        )
    if rows:
        HubRecord.objects.bulk_create(rows, batch_size=500)


def write_document(key, data):
    HubDocument.objects.update_or_create(key=key, defaults={"data": data})


def build_state():
    state = {}
    for document in HubDocument.objects.all():
        state[document.key] = document.data
    grouped = {}
    for record in HubRecord.objects.all().only("collection", "data"):
        grouped.setdefault(record.collection, []).append(record.data)
    state.update(grouped)
    return state


def is_seeded():
    return HubDocument.objects.filter(key="settings").exists()


@transaction.atomic
def replace_state(payload):
    HubRecord.objects.all().delete()
    HubDocument.objects.all().delete()
    for key, value in payload.items():
        if isinstance(value, list):
            replace_collection(key, value)
        else:
            write_document(key, value)


def _current_access():
    document = HubDocument.objects.filter(key="access").first()
    return document.data if document and isinstance(document.data, dict) else {}


@transaction.atomic
def apply_patch(user, patch):
    if not isinstance(patch, dict):
        raise HubPermissionError("Expected an object.")
    access = _current_access()
    role = product_role(user, access)
    matrix = access.get("matrix")
    accepted = {}
    rejected = []
    for key, value in patch.items():
        if key == "access":
            if not isinstance(value, dict) or not access_change_allowed(user, role, matrix, access, value):
                raise HubPermissionError("You cannot change that access setting.")
            accepted[key] = value
            continue
        permission = KEY_PERMISSION.get(key, "settings")
        allowed = permission is None or allows(matrix, role, permission)
        if not allowed:
            if key in SIDE_KEYS:
                continue
            rejected.append(key)
            continue
        accepted[key] = value
    if rejected and not accepted:
        raise HubPermissionError(f"Your role cannot change {rejected[0]}.")
    for key, value in accepted.items():
        if isinstance(value, list):
            HubDocument.objects.filter(key=key).delete()
            replace_collection(key, value)
        else:
            HubRecord.objects.filter(collection=key).delete()
            write_document(key, value)
    return role
