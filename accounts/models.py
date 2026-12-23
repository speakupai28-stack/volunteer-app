"""Who a student is. We keep as little as possible (see the Accounts note)."""
from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.utils import timezone

from programs.models import Interest, Program


def age_from(month, year):
    """Age in whole years. We don't know the day, so during their birthday month
    a student counts as the younger age. That way we never show a place that is
    too old for them."""
    today = timezone.localdate()
    return today.year - year - (1 if today.month <= month else 0)


class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra):
        user = self.model(email=email, **extra)
        user.set_password(password)  # Stored scrambled (hashed), never as typed.
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra):
        return self.create_user(email, password, is_staff=True, is_superuser=True, **extra)

    def get_by_natural_key(self, email):
        return self.get(email=email.lower())


class User(AbstractUser):
    """Logs in with an email instead of a username."""

    username = None
    last_name = None
    first_name = models.CharField("first name", max_length=40, blank=True)
    email = models.EmailField(
        "email", unique=True, error_messages={"unique": "There's already an account with this email."}
    )

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = []
    objects = UserManager()

    def save(self, *args, **kwargs):
        self.email = self.email.lower()
        super().save(*args, **kwargs)

    def __str__(self):
        return self.email


class Profile(models.Model):
    """What we use to match a student with places. Private to them and our team."""

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="profile")
    birth_month = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(12)])
    birth_year = models.PositiveSmallIntegerField()
    city = models.CharField(max_length=20, choices=Program.City.choices, blank=True)
    interests = models.ManyToManyField(Interest, blank=True)

    def __str__(self):
        return f"Profile of {self.user}"

    @property
    def age(self):
        return age_from(self.birth_month, self.birth_year)
