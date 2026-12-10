from django.db import models


class HubRecord(models.Model):
    """One row of a workspace or platform collection, scoped to a tenant when the record has one."""

    collection = models.CharField(max_length=64, db_index=True)
    item_id = models.CharField(max_length=80)
    tenant_code = models.CharField(max_length=40, blank=True, db_index=True)
    name = models.CharField(max_length=200, blank=True)
    status = models.CharField(max_length=40, blank=True)
    data = models.JSONField()

    class Meta:
        ordering = ["id"]
        constraints = [
            models.UniqueConstraint(fields=["collection", "item_id"], name="hub_record_collection_item"),
        ]
        indexes = [
            models.Index(fields=["collection", "tenant_code"], name="hub_record_collection_tenant"),
        ]

    def __str__(self):
        return f"{self.collection}:{self.item_id}"


class HubDocument(models.Model):
    """A single JSON document: settings, the signed-in account, or the role matrix."""

    key = models.CharField(max_length=64, unique=True)
    data = models.JSONField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["key"]

    def __str__(self):
        return self.key
