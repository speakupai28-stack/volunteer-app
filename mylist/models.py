"""A student's own list: places they saved, applied to and joined."""
from django.conf import settings
from django.db import models
from django.utils import timezone

from programs.models import Program


class ListedPlace(models.Model):
    class Step(models.TextChoices):
        SAVED = "saved", "Saved"
        APPLIED = "applied", "Applied"
        JOINED = "joined", "Joined"

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="my_list")
    program = models.ForeignKey(Program, on_delete=models.CASCADE, related_name="on_lists")
    step = models.CharField(max_length=10, choices=Step.choices, default=Step.SAVED)
    changed_on = models.DateField(default=timezone.localdate)

    class Meta:
        ordering = ["-changed_on", "-pk"]
        constraints = [models.UniqueConstraint(fields=["user", "program"], name="once_per_list")]

    def __str__(self):
        return f"{self.user}: {self.program} ({self.step})"

    def can_move_to(self, step):
        """The organization says yes before a student joins, so Applied comes first."""
        return step != self.Step.JOINED or self.step in [self.Step.APPLIED, self.Step.JOINED]


class Shift(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="shifts")
    program = models.ForeignKey(Program, on_delete=models.SET_NULL, null=True, related_name="shifts")
    program_name = models.CharField(max_length=120)
    date = models.DateField()
    hours = models.DecimalField(max_digits=4, decimal_places=2)
    description = models.TextField(max_length=1000)
    submission = models.UUIDField()
    status = models.CharField(max_length=12, default="pending", editable=False)

    class Meta:
        ordering = ["-date", "-pk"]
        constraints = [
            models.UniqueConstraint(fields=["user", "submission"], name="one_shift_per_submission"),
            models.CheckConstraint(check=models.Q(hours__gt=0, hours__lte=12), name="valid_shift_hours"),
        ]
