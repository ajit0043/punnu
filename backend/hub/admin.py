from django.contrib import admin

from .models import HubDocument, HubRecord


@admin.register(HubRecord)
class HubRecordAdmin(admin.ModelAdmin):
    list_display = ("collection", "item_id", "name", "status", "tenant_code")
    list_filter = ("collection", "status")
    search_fields = ("item_id", "name", "tenant_code", "collection")


@admin.register(HubDocument)
class HubDocumentAdmin(admin.ModelAdmin):
    list_display = ("key", "updated_at")
    search_fields = ("key",)
