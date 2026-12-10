from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True

    dependencies = []

    operations = [
        migrations.CreateModel(
            name="HubDocument",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("key", models.CharField(max_length=64, unique=True)),
                ("data", models.JSONField(blank=True, null=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
            ],
            options={"ordering": ["key"]},
        ),
        migrations.CreateModel(
            name="HubRecord",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("collection", models.CharField(db_index=True, max_length=64)),
                ("item_id", models.CharField(max_length=80)),
                ("tenant_code", models.CharField(blank=True, db_index=True, max_length=40)),
                ("name", models.CharField(blank=True, max_length=200)),
                ("status", models.CharField(blank=True, max_length=40)),
                ("data", models.JSONField()),
            ],
            options={"ordering": ["id"]},
        ),
        migrations.AddConstraint(
            model_name="hubrecord",
            constraint=models.UniqueConstraint(fields=("collection", "item_id"), name="hub_record_collection_item"),
        ),
        migrations.AddIndex(
            model_name="hubrecord",
            index=models.Index(fields=["collection", "tenant_code"], name="hub_record_collection_tenant"),
        ),
    ]
