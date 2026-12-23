from django import forms

from .models import Interest, Program


class FilterForm(forms.Form):
    """What a student picks on the first slide. Every field is optional."""

    interest = forms.ModelMultipleChoiceField(
        label="What are you most interested in?",
        queryset=Interest.objects.all(),
        to_field_name="slug",
        widget=forms.CheckboxSelectMultiple,
        required=False,
    )
    other = forms.BooleanField(label="Other", required=False)
    q = forms.CharField(
        label="What else do you like?",
        max_length=80,
        required=False,
        widget=forms.TextInput(attrs={"placeholder": "Try “soccer” or “chess”"}),
    )
    age = forms.TypedChoiceField(
        label="How old are you?",
        choices=[("", "Any")] + [(n, str(n)) for n in range(13, 19)] + [(19, "19+")],
        widget=forms.RadioSelect,
        coerce=int,
        empty_value=None,
        required=False,
    )
    # New cities are added to Program.City in models.py. The list grows by itself.
    city = forms.ChoiceField(
        label="Where?",
        choices=[("", "Anywhere")] + Program.City.choices,
        widget=forms.RadioSelect,
        required=False,
    )
