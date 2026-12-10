from rest_framework import serializers

from .models import Project, Task


class TaskSerializer(serializers.ModelSerializer):
    project_name = serializers.CharField(source="project.name", read_only=True)
    project_code = serializers.CharField(source="project.code", read_only=True)
    assignee_name = serializers.SerializerMethodField()

    class Meta:
        model = Task
        fields = [
            "id",
            "project",
            "project_name",
            "project_code",
            "title",
            "description",
            "status",
            "priority",
            "assignee",
            "assignee_name",
            "due_date",
            "created_by",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_by", "created_at", "updated_at"]

    def get_assignee_name(self, obj):
        return obj.assignee.display_name() if obj.assignee_id else ""


class ProjectSerializer(serializers.ModelSerializer):
    owner_name = serializers.SerializerMethodField()
    task_count = serializers.SerializerMethodField()
    done_count = serializers.SerializerMethodField()

    class Meta:
        model = Project
        fields = [
            "id",
            "name",
            "code",
            "description",
            "status",
            "start_date",
            "end_date",
            "owner",
            "owner_name",
            "task_count",
            "done_count",
            "created_by",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_by", "created_at", "updated_at"]

    def get_owner_name(self, obj):
        return obj.owner.display_name() if obj.owner_id else ""

    def get_task_count(self, obj):
        value = getattr(obj, "task_count", None)
        if isinstance(value, int):
            return value
        return obj.tasks.count()

    def get_done_count(self, obj):
        value = getattr(obj, "done_count", None)
        if isinstance(value, int):
            return value
        return obj.tasks.filter(status=Task.Status.DONE).count()

    def validate_code(self, value):
        return value.strip().upper()

    def validate(self, attrs):
        start = attrs.get("start_date", getattr(self.instance, "start_date", None))
        end = attrs.get("end_date", getattr(self.instance, "end_date", None))
        if start and end and end < start:
            raise serializers.ValidationError("End date cannot be before the start date.")
        return attrs


class ProjectDetailSerializer(ProjectSerializer):
    tasks = TaskSerializer(many=True, read_only=True)

    class Meta(ProjectSerializer.Meta):
        fields = ProjectSerializer.Meta.fields + ["tasks"]
