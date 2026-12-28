"""Takes a student's request and picks what to send back (see Request-response cycle)."""
from django.db.models import Q
from django.http import QueryDict
from django.shortcuts import get_object_or_404, render

from mylist.models import ListedPlace
from mylist.views import too_young

from .forms import FilterForm
from .models import Interest, Program


FIRST_SHOWN = 6  # The rest wait behind a button, so the page isn't overwhelming.


def put_best_first(programs, interests, typed, age):
    """Adds the reason each place fits, then puts the ones matching the most picks on top."""
    slugs = {interest.slug for interest in interests or []}
    for program in programs:
        program.matches = [interest.name for interest in program.interests.all() if interest.slug in slugs]
        text = [program.name, program.organization, program.summary, program.description]
        text += [interest.name for interest in program.interests.all()]
        if typed and any(typed.lower() in part.lower() for part in text):
            program.matches.append(f"“{typed}”")
        if program.matches:
            program.reason = "Because you picked " + ", ".join(program.matches)
        else:
            program.reason = f"Open to you at {age}" if age and age < 19 else ""
    return sorted(programs, key=lambda program: -len(program.matches))


def picks_without_a_place(programs, interests, age, city):
    """Says so when a pick has nothing here, instead of quietly leaving it out."""
    found = {interest.pk for program in programs for interest in program.interests.all()}
    missing = [interest for interest in interests or [] if interest.pk not in found]
    others = Program.objects.public().filter(interests__in=missing)
    if age:
        others = others.filter(min_age__lte=age)
    return [interest.name for interest in missing], bool(city and missing and others.exists())


def starting_picks(request):
    """The picks in the address. A logged-in student starts with the ones from their profile."""
    profile = getattr(request.user, "profile", None) if request.user.is_authenticated else None
    data = request.GET
    if profile and not data:
        data = QueryDict(mutable=True)
        data.setlist("interest", [interest.slug for interest in profile.interests.all()])
        data["city"] = profile.city
        data["age"] = str(min(profile.age, 19))
    return data


def magic_house(request):
    """The front page: every interest is a book. Picks go on to program_list."""
    form = FilterForm(starting_picks(request))
    form.is_valid()
    chosen = form.cleaned_data
    books = [{"slug": interest.slug, "name": interest.name} for interest in Interest.objects.all()]
    picked = [interest.slug for interest in chosen.get("interest") or []]
    if chosen.get("other") and chosen.get("q"):
        picked.append("other")
    start = {"books": books + [{"slug": "other", "name": "Something else"}], "picked": picked}
    return render(request, "programs/house.html", {"form": form, "start": start})


def program_list(request):
    data = starting_picks(request)
    form = FilterForm(data)
    form.is_valid()  # A filter that makes no sense is left out instead of causing an error.
    chosen = form.cleaned_data
    interests, age, city = chosen.get("interest"), chosen.get("age"), chosen.get("city")
    typed = chosen.get("q") if chosen.get("other") else ""

    programs = Program.objects.public().prefetch_related("interests")
    if age:
        # Our promise: places that take you. Programs for older students are left out.
        programs = programs.filter(min_age__lte=age)
    if city:
        programs = programs.filter(city=city)

    # Any building they tapped counts as a match, and so does what they typed for "Other".
    interested_in = Q()
    if interests:
        interested_in |= Q(interests__in=interests)
    if typed:
        for field in ["name", "organization", "summary", "description", "interests__name"]:
            interested_in |= Q(**{f"{field}__icontains": typed})
    if interested_in:
        programs = programs.filter(interested_in).distinct()

    programs = put_best_first(programs, interests, typed, age)
    missing, found_elsewhere = picks_without_a_place(programs, interests, age, city)

    picks = data.copy()
    picks.pop("show", None)
    picks.pop("all", None)
    show_all = "all" in request.GET
    anywhere = picks.copy()
    anywhere["city"] = ""
    anywhere["show"] = "places"
    # Where the Save buttons come back to.
    here = picks.copy()
    here["show"] = "places"
    if show_all:
        here["all"] = "1"
    city_label = dict(form.fields["city"].choices)[city or ""]
    picked = [interest.name for interest in interests or []]
    if typed:
        picked.append(f"“{typed}”")
    if age:
        picked.append("Age 19+" if age == 19 else f"Age {age}")
    if city:
        picked.append(city_label)
    steps = {}
    if request.user.is_authenticated:
        steps = dict(ListedPlace.objects.filter(user=request.user).values_list("program_id", "step"))
    for program in programs:
        program.step = steps.get(program.pk, "")
        program.can_save = not too_young(request.user, program)
    return render(
        request,
        "programs/list.html",
        {
            "form": form,
            "programs": programs,
            "typed": typed,
            "filtered": bool(interests or typed or age or city),
            "city_label": city_label,
            "picked": picked,
            "missing": missing,
            "anywhere": anywhere.urlencode() if found_elsewhere else "",
            "in_city": city_label if city else "",
            "first_shown": len(programs) if show_all else FIRST_SHOWN,
            "waiting": 0 if show_all else max(len(programs) - FIRST_SHOWN, 0),
            "here": f"{request.path}?{here.urlencode()}",
            "picks": picks.urlencode(),
            "on_places": request.GET.get("show") == "places",
            "from_house": "house" in request.GET,
        },
    )


def program_detail(request, pk):
    program = get_object_or_404(Program.objects.public().prefetch_related("interests"), pk=pk)
    back = request.GET.copy()
    back.pop("from", None)
    back["show"] = "places"
    place = None
    if request.user.is_authenticated:
        place = ListedPlace.objects.filter(user=request.user, program=program).first()
    return render(
        request,
        "programs/detail.html",
        {
            "program": program,
            "back": back.urlencode(),
            "from_list": request.GET.get("from") == "list",
            "place": place,
            "too_young": too_young(request.user, program),
            "next": request.get_full_path() + "#next",
        },
    )
