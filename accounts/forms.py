from django import forms
from django.contrib.auth.forms import AuthenticationForm
from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from django.utils import timezone
from django.utils.dates import MONTHS

from programs.models import Interest, Program

from .models import Profile, User, age_from

MINIMUM_AGE = 13


def years():
    now = timezone.localdate().year
    return [("", "Year")] + [(y, y) for y in range(now, now - 90, -1)]


class DetailsForm(forms.ModelForm):
    """The details sign-up and My account share."""

    birth_month = forms.TypedChoiceField(label="Birth month", choices=[("", "Month")] + list(MONTHS.items()), coerce=int)
    birth_year = forms.TypedChoiceField(
        label="Birth year", choices=years, coerce=int, help_text="So we only show places that take your age."
    )
    city = forms.ChoiceField(label="Where do you want to help?", choices=[("", "Anywhere")] + Program.City.choices, required=False)
    interests = forms.ModelMultipleChoiceField(
        label="What are you most interested in?",
        queryset=Interest.objects.all(),
        to_field_name="slug",
        widget=forms.CheckboxSelectMultiple,
        required=False,
    )

    class Meta:
        model = User
        fields = ["first_name", "email"]

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields["first_name"].required = True
        self.fields["first_name"].widget.attrs["autocomplete"] = "given-name"
        self.fields["email"].widget.attrs["autocomplete"] = "email"
        self.fields["birth_month"].widget.attrs["autocomplete"] = "bday-month"
        self.fields["birth_year"].widget.attrs["autocomplete"] = "bday-year"

    def clean_email(self):
        return self.cleaned_data["email"].lower()

    def clean(self):
        data = super().clean()
        month, year = data.get("birth_month"), data.get("birth_year")
        if month and year and age_from(month, year) < MINIMUM_AGE:
            self.add_error(
                "birth_year",
                f"You need to be {MINIMUM_AGE} or older to have an account. You can still look for places without one.",
            )
        return data

    @transaction.atomic
    def save(self, commit=True):
        user = super().save()
        profile, _ = Profile.objects.update_or_create(
            user=user, defaults={name: self.cleaned_data[name] for name in ["birth_month", "birth_year", "city"]}
        )
        profile.interests.set(self.cleaned_data["interests"])
        return user


class SignUpForm(DetailsForm):
    password = forms.CharField(
        help_text="At least 8 characters, and not an easy one like “password123”.",
        strip=False,
        widget=forms.PasswordInput(attrs={"autocomplete": "new-password"}),
    )
    field_order = ["first_name", "email", "password", "birth_month", "birth_year", "city", "interests"]

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # We don't ask again: what they tapped in town comes along quietly.
        self.fields["interests"].widget = forms.MultipleHiddenInput()

    def _post_clean(self):
        super()._post_clean()
        if self.cleaned_data.get("password"):
            try:
                validate_password(self.cleaned_data["password"], self.instance)
            except forms.ValidationError as error:
                self.add_error("password", error)

    def save(self, commit=True):
        self.instance.set_password(self.cleaned_data["password"])
        return super().save()


class AccountForm(DetailsForm):
    current_password = forms.CharField(
        label="Your password",
        help_text="Only needed if you're changing your email.",
        required=False,
        strip=False,
        widget=forms.PasswordInput(attrs={"autocomplete": "current-password"}),
    )
    field_order = ["first_name", "email", "current_password", "birth_month", "birth_year", "city", "interests"]

    def clean(self):
        data = super().clean()
        if "email" in self.changed_data and data.get("email") != self.initial.get("email"):
            if not self.instance.check_password(data.get("current_password") or ""):
                self.add_error("current_password", "Type your password to change your email.")
        return data


class LoginForm(AuthenticationForm):
    error_messages = {
        "invalid_login": "That email and password don't match. Check them and try again.",
        "inactive": "This account is turned off.",
    }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields["username"].label = "Email"
        self.fields["username"].widget = forms.EmailInput(attrs={"autocomplete": "email", "autofocus": True})

    def clean_username(self):
        return self.cleaned_data["username"].lower()


class DeleteForm(forms.Form):
    password = forms.CharField(
        label="Type your password to delete your account",
        strip=False,
        widget=forms.PasswordInput(attrs={"autocomplete": "current-password"}),
    )

    def __init__(self, user, *args, **kwargs):
        self.user = user
        super().__init__(*args, **kwargs)

    def clean_password(self):
        if not self.user.check_password(self.cleaned_data["password"]):
            raise forms.ValidationError("That isn't your password.")
        return self.cleaned_data["password"]
