"""My list. Every request only looks at request.user's own list."""
from django.contrib import messages
from django.contrib.auth.decorators import login_required
from django.shortcuts import get_object_or_404, redirect, render
from django.utils import timezone
from django.utils.http import url_has_allowed_host_and_scheme
from django.views.decorators.http import require_POST

from programs.models import Program

from .models import ListedPlace

Step = ListedPlace.Step


def too_young(user, program):
    profile = getattr(user, "profile", None)
    return bool(profile and profile.age < program.min_age)


@login_required
def my_list(request):
    places = list(
        ListedPlace.objects.filter(user=request.user).select_related("program").prefetch_related("program__interests")
    )
    public = set(Program.objects.public().filter(pk__in=[p.program_id for p in places]).values_list("pk", flat=True))
    for place in places:
        place.is_public = place.program_id in public
    groups = [
        ("You're in", [p for p in places if p.step == Step.JOINED]),
        ("Waiting to hear back", [p for p in places if p.step == Step.APPLIED]),
        ("Saved for later", [p for p in places if p.step == Step.SAVED]),
    ]
    return render(request, "mylist/my_list.html", {"groups": groups, "places": places})


@login_required
@require_POST
def move(request, pk):
    """Save a place, move it one step, or take it off the list."""
    step = request.POST.get("step")
    place = ListedPlace.objects.filter(user=request.user, program_id=pk).first()

    if step == "remove":
        if place and place.step != Step.JOINED:
            place.delete()
    elif step in Step.values:
        if place is None:
            # Only places on the site can be added, and only if they take this student's age.
            program = get_object_or_404(Program.objects.public(), pk=pk)
            if too_young(request.user, program):
                messages.error(request, f"This place takes people {program.min_age} and older.")
            elif step != Step.JOINED:
                ListedPlace.objects.get_or_create(user=request.user, program=program, defaults={"step": step})
        elif place.can_move_to(step) and place.step != step:
            place.step = step
            place.changed_on = timezone.localdate()
            place.save()

    back = request.POST.get("next", "")
    if not url_has_allowed_host_and_scheme(back, allowed_hosts={request.get_host()}, require_https=request.is_secure()):
        back = "my_list"
    return redirect(back)
