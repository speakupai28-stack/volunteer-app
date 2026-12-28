import re

from django.core import mail
from django.test import TestCase
from django.utils import timezone

from programs.models import Interest, Program

from .models import Profile, User, age_from

PASSWORD = "Maple-river-42"


class AccountTests(TestCase):
    def setUp(self):
        self.art = Interest.objects.create(name="Arts", slug="arts")
        self.year = timezone.localdate().year

    def details(self, **extra):
        return {"first_name": "Sam", "email": "Sam@Example.com", "password": PASSWORD, "birth_month": 1,
                "birth_year": self.year - 16, "city": "richmond", "interests": ["arts"], **extra}

    def join(self, **extra):
        return self.client.post("/sign-up/", self.details(**extra))

    def test_sign_up_keeps_town_picks_without_asking_again(self):
        page = self.client.get("/sign-up/?interest=arts&interest=made-up")
        self.assertNotContains(page, "most interested in")
        self.assertContains(page, '<input type="hidden" name="interests" value="arts"')
        self.assertNotContains(page, "made-up\"")

    def test_sign_up_saves_details_logs_in_and_hides_the_password(self):
        self.assertRedirects(self.join(), "/places/")
        user = User.objects.get()
        self.assertEqual((user.email, user.profile.city), ("sam@example.com", "richmond"))
        self.assertEqual(list(user.profile.interests.all()), [self.art])
        self.assertNotIn(PASSWORD, user.password)
        self.assertContains(self.client.get("/places/"), "Sam")

    def test_under_13_cannot_join_and_nothing_is_saved(self):
        page = self.join(birth_year=self.year - 11)
        self.assertContains(page, "13 or older")
        self.assertFalse(User.objects.exists())

    def test_birthday_month_counts_as_the_younger_age(self):
        today = timezone.localdate()
        self.assertEqual(age_from(today.month, today.year - 13), 12)

    def test_same_email_and_weak_passwords_are_refused(self):
        self.join()
        self.client.post("/log-out/")
        self.assertContains(self.join(email="SAM@example.com"), "already an account")
        self.assertContains(self.join(email="b@example.com", password="password123"), "too common")
        self.assertEqual(User.objects.count(), 1)

    def test_log_in_ignores_capitals_and_log_out_works(self):
        self.join()
        self.client.post("/log-out/")
        self.assertNotIn("_auth_user_id", self.client.session)
        self.assertContains(self.client.post("/log-in/", {"username": "sam@example.com", "password": "nope"}), "don&#x27;t match")
        self.assertRedirects(self.client.post("/log-in/", {"username": "SAM@example.com", "password": PASSWORD}), "/places/")

    def test_town_starts_with_saved_picks_but_can_be_cleared(self):
        self.join()
        for name, age, city in [("Fits", 14, "richmond"), ("Too old", 18, "richmond"), ("Other city", 14, "vancouver")]:
            Program.objects.create(name=name, organization="O", summary="S", description="D", city=city,
                                   time_commitment="1h", min_age=age, status="listed", is_sample=True).interests.add(self.art)
        self.assertEqual([p.name for p in self.client.get("/places/").context["programs"]], ["Fits"])
        self.assertEqual(len(self.client.get("/places/?picked=1").context["programs"]), 3)

    def test_magic_house_starts_with_saved_picks(self):
        self.join()
        page = self.client.get("/")
        self.assertEqual(page.context["start"]["picked"], ["arts"])
        self.assertContains(page, 'name="picked" value="1"')  # Lets a student clear their picks.
        self.assertEqual(self.client.get("/?picked=1").context["start"]["picked"], [])

    def test_account_pages_need_a_login_and_only_change_your_own(self):
        for url in ["/account/", "/account/delete/", "/account/password/"]:
            self.assertRedirects(self.client.get(url), f"/log-in/?next={url}")
        other = User.objects.create_user("other@example.com", PASSWORD, first_name="Other")
        self.join()
        self.assertNotContains(self.client.get("/account/"), "other@example.com")
        self.client.post("/account/", self.details(first_name="Alex", email="sam@example.com", id=other.pk, user=other.pk))
        other.refresh_from_db()
        self.assertEqual(other.first_name, "Other")
        self.assertTrue(User.objects.filter(first_name="Alex", email="sam@example.com").exists())

    def test_changing_email_needs_the_password(self):
        self.join()
        self.assertContains(self.client.post("/account/", self.details(email="new@example.com")), "Type your password")
        self.assertRedirects(self.client.post("/account/", self.details(email="new@example.com", current_password=PASSWORD)), "/account/")

    def test_delete_needs_the_password_and_erases_everything(self):
        self.join()
        self.client.post("/account/delete/", {"password": "wrong"})
        self.assertTrue(User.objects.exists())
        self.client.post("/account/delete/", {"password": PASSWORD})
        self.assertFalse(User.objects.exists() or Profile.objects.exists())

    def test_forgot_password(self):
        self.join()
        self.client.post("/log-out/")
        self.client.post("/forgot/", {"email": "nobody@example.com"})
        self.assertEqual(len(mail.outbox), 0)
        self.client.post("/forgot/", {"email": "sam@example.com"})
        link = re.search(r"http://testserver(/\S+)", mail.outbox[0].body).group(1)
        page = self.client.get(link, follow=True)
        new = "Cedar-tram-77"
        self.client.post(page.request["PATH_INFO"], {"new_password1": new, "new_password2": new})
        self.assertTrue(self.client.login(username="sam@example.com", password=new))
        self.assertContains(self.client.get(link, follow=True), "work anymore")

    def test_admin_pages_open(self):
        admin = User.objects.create_superuser("admin@example.com", PASSWORD)
        self.join()
        self.client.force_login(admin)
        student = User.objects.get(email="sam@example.com")
        for url in ["/admin/accounts/user/", "/admin/accounts/user/add/", f"/admin/accounts/user/{student.pk}/change/", "/admin/programs/program/add/"]:
            self.assertEqual(self.client.get(url).status_code, 200, url)
        self.assertEqual(self.client.get("/places/").status_code, 200)
