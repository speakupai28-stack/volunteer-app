import uuid
from decimal import Decimal

from django import forms
from django.contrib import messages
from django.contrib.auth import get_user_model
from django.contrib.auth.decorators import login_required
from django.db import transaction
from django.db.models import F, Sum
from django.shortcuts import redirect, render
from django.utils import timezone

from programs.models import Program
from .models import ListedPlace, Shift


class ShiftForm(forms.Form):
    program = forms.ModelChoiceField(queryset=Program.objects.none(), label="Where did you volunteer?")
    date = forms.DateField(label="Shift date", widget=forms.DateInput(attrs={"type": "date"}))
    hours = forms.DecimalField(label="Hours", min_value=Decimal("0.01"), max_value=12, decimal_places=2,
                               widget=forms.NumberInput(attrs={"step": "0.01", "placeholder": "2.5"}))
    description = forms.CharField(label="What did you do?", max_length=1000, widget=forms.Textarea(attrs={"rows": 3}))
    submission = forms.UUIDField(widget=forms.HiddenInput, initial=uuid.uuid4)

    def __init__(self, *args, programs, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields["program"].queryset = programs
        self.fields["date"].widget.attrs["max"] = timezone.localdate().isoformat()

    def clean_date(self):
        date = self.cleaned_data["date"]
        if date > timezone.localdate():
            raise forms.ValidationError("Choose today or an earlier date.")
        return date


@transaction.atomic
def save_shift(user, form):
    # Take the writer lock before reading the total, including on SQLite.
    get_user_model().objects.filter(pk=user.pk).update(last_login=F("last_login"))
    data = form.cleaned_data
    shifts = Shift.objects.filter(user=user)
    if shifts.filter(submission=data["submission"]).exists():
        return True
    if not ListedPlace.objects.filter(user=user, program=data["program"], step=ListedPlace.Step.JOINED).exists():
        form.add_error("program", "Choose a program you have joined.")
        return False
    total = shifts.filter(date=data["date"]).aggregate(total=Sum("hours"))["total"] or 0
    if total + data["hours"] > 12:
        form.add_error("hours", "Your shifts can total up to 12 hours per day across all programs.")
        return False
    Shift.objects.create(user=user, program_name=data["program"].name, **data)
    return True


@login_required
def hours(request):
    programs = Program.objects.filter(on_lists__user=request.user, on_lists__step=ListedPlace.Step.JOINED)
    initial = {"date": timezone.localdate(), "program": request.GET.get("program", "")}
    form = ShiftForm(request.POST if request.method == "POST" else None, programs=programs, initial=initial)
    if request.method == "POST" and form.is_valid() and save_shift(request.user, form):
        messages.success(request, "Shift saved as pending.")
        return redirect("hours")
    shifts = Shift.objects.filter(user=request.user)
    return render(request, "mylist/hours.html", {
        "form": form, "has_programs": programs.exists(), "shifts": shifts,
        "pending": shifts.filter(status="pending").aggregate(total=Sum("hours"))["total"] or 0,
    })
