"""Sign-up, login and My account. Every page here only touches request.user, the
person who is logged in, so nobody can open someone else's account."""
from django.contrib import messages
from django.contrib.auth import login, logout
from django.contrib.auth.decorators import login_required
from django.shortcuts import redirect, render
from django.utils.http import url_has_allowed_host_and_scheme
from django.views.decorators.debug import sensitive_post_parameters

from programs.models import Interest

from .forms import AccountForm, DeleteForm, SignUpForm
from .models import Profile, User


@sensitive_post_parameters()
def sign_up(request):
    if request.user.is_authenticated:
        return redirect("program_list")
    # Someone who came from a place goes back to it afterward (only on this site).
    after = request.GET.get("next", "")
    if not url_has_allowed_host_and_scheme(after, allowed_hosts={request.get_host()}, require_https=request.is_secure()):
        after = ""
    # Buildings and city they already picked on the town page come along.
    tapped = Interest.objects.filter(slug__in=request.GET.getlist("interest"))
    picks = {"interests": [interest.slug for interest in tapped], "city": request.GET.get("city", "")}
    form = SignUpForm(request.POST or None, initial=picks)
    if request.method == "POST" and form.is_valid():
        user = form.save()
        login(request, user)
        messages.success(request, f"Welcome, {user.first_name}! Your picks are saved.")
        return redirect(after or "program_list")
    return render(request, "accounts/sign_up.html", {"form": form, "after": after})


@login_required
@sensitive_post_parameters()
def account(request):
    profile = Profile.objects.filter(user=request.user).first()
    initial = {}
    if profile:
        initial = {
            "birth_month": profile.birth_month,
            "birth_year": profile.birth_year,
            "city": profile.city,
            "interests": [interest.slug for interest in profile.interests.all()],
        }
    # A separate copy, so a mistake in the form doesn't change the page header.
    user = User.objects.get(pk=request.user.pk)
    form = AccountForm(request.POST or None, instance=user, initial=initial)
    if request.method == "POST" and form.is_valid():
        form.save()
        messages.success(request, "Your changes are saved.")
        return redirect("account")
    return render(request, "accounts/account.html", {"form": form})


@login_required
@sensitive_post_parameters()
def delete_account(request):
    form = DeleteForm(request.user, request.POST or None)
    if request.method == "POST" and form.is_valid():
        user = request.user
        logout(request)
        user.delete()
        messages.success(request, "Your account and everything in it is deleted.")
        return redirect("program_list")
    return render(
        request,
        "accounts/form_page.html",
        {
            "form": form,
            "heading": "Delete your account?",
            "text": "This erases your name, email, birth month and year, picks and list. It can't be undone.",
            "button": "Delete my account",
            "danger": True,
        },
    )
