"""What the website remembers about each program (see the Database note)."""
from django.core.exceptions import ValidationError
from django.db import models
from django.db.models import Q
from django.urls import reverse


class Interest(models.Model):
    """Something a student cares about, such as animals or the environment."""

    name = models.CharField(max_length=40, unique=True)
    slug = models.SlugField(unique=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class ProgramQuerySet(models.QuerySet):
    def public(self):
        """Programs students may see: listed, and checked by us (or a sample)."""
        return self.filter(status=Program.Status.LISTED).filter(
            Q(last_checked__isnull=False) | Q(is_sample=True)
        )


class Program(models.Model):
    class City(models.TextChoices):
        VANCOUVER = "vancouver", "Vancouver"
        RICHMOND = "richmond", "Richmond"

    class Status(models.TextChoices):
        WAITING = "waiting", "Waiting for our check"
        LISTED = "listed", "On the site"
        HIDDEN = "hidden", "Hidden"

    class Picture(models.TextChoices):
        ANIMALS = "animals", "Barn"
        ARTS = "arts", "Theatre tent"
        ENVIRONMENT = "environment", "Treehouse"
        FOOD = "food", "Food shop"
        NEED = "need", "House with a heart"
        HEALTH = "health", "Clinic"
        KIDS = "kids", "School"
        SENIORS = "seniors", "House"
        SPORTS = "sports", "Sports dome"
        TECH = "tech", "Tech building"
        GARDEN = "garden", "Greenhouse"
        SHORE = "shore", "Lighthouse"
        LIBRARY = "library", "Library"
        VAN = "van", "Delivery van"
        COOKING = "cooking", "Restaurant"
        GAMING = "gaming", "Arcade"
        HISTORY = "history", "Castle"
        LANGUAGES = "languages", "Globe building"
        MAKING = "making", "Workshop"
        MUSIC = "music", "Concert stage"
        OUTDOORS = "outdoors", "Tent"
        PHOTO = "photo", "Camera building"
        SCIENCE = "science", "Observatory"

    name = models.CharField(max_length=120)
    organization = models.CharField(max_length=120)
    summary = models.CharField(max_length=160, help_text="One sentence for the card.")
    description = models.TextField(help_text="What a student would actually do.")
    city = models.CharField(max_length=20, choices=City.choices)
    area = models.CharField(max_length=80, blank=True, help_text="Neighbourhood, if known.")
    time_commitment = models.CharField(max_length=80, help_text="Example: 3 hours, Saturdays")
    interests = models.ManyToManyField(Interest, related_name="programs")
    picture = models.CharField(
        max_length=20, choices=Picture.choices, blank=True,
        help_text="Leave empty to use the picture for its first interest.",
    )

    # Requirements. The organization sets these; we only show them.
    min_age = models.PositiveSmallIntegerField("youngest age accepted")
    needs_parent_consent = models.BooleanField(default=False)
    needs_record_check = models.BooleanField(default=False)
    needs_training = models.BooleanField(default=False)

    apply_url = models.URLField("link to the organization's form", blank=True)

    # Only we see these.
    contact_email = models.EmailField(blank=True, help_text="Private. Never shown to students.")
    notes = models.TextField(blank=True, help_text="Private notes from our check.")

    status = models.CharField(max_length=10, choices=Status.choices, default=Status.WAITING)
    last_checked = models.DateField(null=True, blank=True)
    is_sample = models.BooleanField(default=False, help_text="Made up, for testing only.")

    objects = ProgramQuerySet.as_manager()

    class Meta:
        ordering = ["min_age", "name"]

    def __str__(self):
        return f"{self.name} ({self.organization})"

    def clean(self):
        if self.status == self.Status.LISTED and not self.last_checked and not self.is_sample:
            raise ValidationError(
                {"last_checked": "Check this program and add the date before putting it on the site."}
            )

    @property
    def drawing(self):
        """Which picture to show: the one we chose, or the one for its first interest."""
        first = next(iter(self.interests.all()), None)
        return self.picture or (first.slug if first else "")

    def get_absolute_url(self):
        return reverse("program_detail", args=[self.pk])
