from django.test import TestCase
from django.utils import timezone

from accounts.models import Profile, User
from programs.models import Program

from .models import ListedPlace


def program(name="Garden", **extra):
    values = dict(name=name, organization="Org", summary="S", description="D", city="vancouver", time_commitment="1h",
                  min_age=14, status="listed", last_checked=timezone.localdate(), apply_url="https://example.org/form")
    values.update(extra)
    return Program.objects.create(**values)


class MyListTests(TestCase):
    def setUp(self):
        self.sam, self.alex = self.student("sam", 16), self.student("alex", 16)
        self.garden = program()
        self.client.force_login(self.sam)

    def student(self, name, age):
        user = User.objects.create_user(f"{name}@example.com", "x", first_name=name)
        Profile.objects.create(user=user, birth_month=1, birth_year=timezone.localdate().year - age - 1)
        return user

    def move(self, step, place=None, **extra):
        return self.client.post(f"/programs/{(place or self.garden).pk}/step/", {"step": step, **extra})

    def step(self, user=None):
        place = ListedPlace.objects.filter(user=user or self.sam, program=self.garden).first()
        return place and place.step

    def test_save_apply_join_and_undo(self):
        for step in ["saved", "applied", "joined", "applied", "saved"]:
            self.move(step)
            self.assertEqual(self.step(), step)
            self.assertContains(self.client.get("/my-list/"), "Garden")
            self.assertEqual(self.client.get(f"/programs/{self.garden.pk}/").status_code, 200)
        self.move("remove")
        self.assertIsNone(self.step())

    def test_cannot_join_before_applying(self):
        self.move("joined")
        self.assertIsNone(self.step())
        self.move("saved")
        self.move("joined")
        self.assertEqual(self.step(), "saved")

    def test_joined_places_cannot_be_removed_by_accident(self):
        self.move("applied")
        self.move("joined")
        self.move("remove")
        self.assertEqual(self.step(), "joined")

    def test_lists_are_private(self):
        self.move("saved")
        self.client.force_login(self.alex)
        self.assertNotContains(self.client.get("/my-list/"), "Garden")
        self.move("remove")
        self.assertEqual(self.step(self.sam), "saved")

    def test_need_to_log_in_and_use_a_button(self):
        self.assertEqual(self.client.get(f"/programs/{self.garden.pk}/step/").status_code, 405)
        self.client.logout()
        self.assertEqual(self.client.get("/my-list/").status_code, 302)
        self.move("saved")
        self.assertFalse(ListedPlace.objects.exists())
        self.assertContains(self.client.get(f"/programs/{self.garden.pk}/"), "Sign up to save")

    def test_too_young(self):
        older = program("Driver", min_age=19)
        self.move("saved", older)
        self.assertFalse(ListedPlace.objects.exists())
        self.assertContains(self.client.get(f"/programs/{older.pk}/"), "19 and older")

    def test_places_not_on_the_site(self):
        self.assertEqual(self.move("saved", program("Waiting", status="waiting")).status_code, 404)
        self.move("applied")
        Program.objects.update(status="hidden")
        self.assertContains(self.client.get("/my-list/"), "while we check it")
        self.move("joined")
        self.assertEqual(self.step(), "joined")

    def test_only_goes_back_to_this_site(self):
        self.assertRedirects(self.move("saved", next="https://bad.example/"), "/my-list/")
        self.assertEqual(self.move("applied", next=f"/programs/{self.garden.pk}/#next").url, f"/programs/{self.garden.pk}/#next")

    def test_sign_up_returns_to_the_place(self):
        self.client.logout()
        details = {"first_name": "Jo", "email": "jo@example.com", "password": "Maple-river-42", "birth_month": 1, "birth_year": timezone.localdate().year - 17}
        url = f"/programs/{self.garden.pk}/"
        self.assertRedirects(self.client.post(f"/sign-up/?next={url}", details), url)
        self.client.logout()
        details["email"] = "jo2@example.com"
        self.assertRedirects(self.client.post("/sign-up/?next=https://bad.example/", details), "/places/")
