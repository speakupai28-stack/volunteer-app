from django.core.exceptions import ValidationError
from django.core.management import call_command
from django.template.loader import render_to_string
from django.test import TestCase
from django.utils import timezone

from .models import Interest, Program


def make(name, **extra):
    values = dict(
        name=name, organization="Org", summary="Summary", description="Text", city="vancouver",
        time_commitment="2 hours", min_age=14, status="listed", last_checked=timezone.localdate(),
        contact_email="private@example.com", notes="private note",
    )
    values.update(extra)
    return Program.objects.create(**values)


class FindingProgramsTests(TestCase):
    def names(self, **filters):
        return {p.name for p in self.client.get("/places/", filters).context["programs"]}

    def test_age_leaves_out_programs_for_older_students(self):
        make("Thirteen", min_age=13), make("Sixteen", min_age=16)
        self.assertEqual(self.names(age=15), {"Thirteen"})
        self.assertEqual(self.names(age=16), {"Thirteen", "Sixteen"})

    def test_students_only_see_listed_and_checked_programs(self):
        make("Good")
        hidden = [make("Waiting", status="waiting"), make("Hidden", status="hidden"), make("Unchecked", last_checked=None)]
        self.assertEqual(self.names(), {"Good"})
        for program in hidden:
            self.assertEqual(self.client.get(program.get_absolute_url()).status_code, 404)

    def test_cannot_list_a_real_program_without_a_check(self):
        with self.assertRaises(ValidationError):
            Program(status="listed").clean()

    def test_city_interest_and_search(self):
        art = Interest.objects.create(name="Arts", slug="arts")
        make("Mural", city="richmond").interests.add(art)
        make("Garden")
        self.assertEqual(self.names(city="richmond"), {"Mural"})
        self.assertEqual(self.names(interest="arts"), {"Mural"})
        food = Interest.objects.create(name="Food", slug="food")
        make("Kitchen").interests.add(food, art)
        programs = self.client.get("/places/", {"interest": ["arts", "food"]}).context["programs"]
        self.assertEqual(sorted(p.name for p in programs), ["Kitchen", "Mural"])
        self.assertEqual(self.names(other="on", q="gard"), {"Garden"})

    def test_other_adds_to_the_buildings_and_is_ignored_when_off(self):
        art = Interest.objects.create(name="Arts", slug="arts")
        make("Mural").interests.add(art)
        make("Chess club"), make("Garden")
        self.assertEqual(self.names(interest="arts", other="on", q="chess"), {"Mural", "Chess club"})
        self.assertEqual(self.names(interest="arts", q="chess"), {"Mural"})
        self.assertEqual(self.names(other="on", q=""), {"Mural", "Chess club", "Garden"})

    def test_going_back_keeps_what_the_student_picked(self):
        program = make("Good")
        page = self.client.get("/places/", {"age": 15, "show": "places"})
        self.assertContains(page, f'href="{program.get_absolute_url()}?age=15"')
        page = self.client.get(program.get_absolute_url(), {"age": 15})
        self.assertContains(page, 'href="/places/?age=15&amp;show=places"')

    def test_nonsense_filters_do_not_break_the_page(self):
        make("Good")
        self.assertEqual(self.names(age="abc", city="mars", interest="nope"), {"Good"})

    def test_private_details_never_reach_students(self):
        page = self.client.get(make("Good").get_absolute_url())
        self.assertNotContains(page, "private@example.com")
        self.assertNotContains(page, "private note")

    def test_samples_are_labelled_and_removable(self):
        call_command("add_samples", verbosity=0)
        call_command("add_samples", verbosity=0)
        self.assertEqual(Program.objects.count(), 22)
        self.assertContains(self.client.get("/places/"), "Sample, not a real program", count=22)
        make("Real")
        call_command("add_samples", "--remove", verbosity=0)
        self.assertEqual(self.names(), {"Real"})


class PlacesPageTests(TestCase):
    def setUp(self):
        self.arts = Interest.objects.create(name="Arts", slug="arts")
        self.food = Interest.objects.create(name="Food", slug="food")

    def student(self, age=16):
        from accounts.models import Profile, User
        user = User.objects.create_user("sam@example.com", "x", first_name="Sam")
        Profile.objects.create(user=user, birth_month=1, birth_year=timezone.localdate().year - age - 1)
        self.client.force_login(user)

    def test_best_matches_come_first_with_the_reason(self):
        make("A one").interests.add(self.arts)
        make("B both").interests.add(self.arts, self.food)
        page = self.client.get("/places/", {"interest": ["arts", "food"], "show": "places"})
        self.assertEqual([p.name for p in page.context["programs"]], ["B both", "A one"])
        self.assertContains(page, "Because you picked Arts, Food")
        page = self.client.get("/places/", {"other": "on", "q": "<b>one", "age": 16, "city": "vancouver", "show": "places"})
        self.assertNotContains(page, "<b>one")
        self.assertEqual(page.context["picked"], ["“<b>one”", "Age 16", "Vancouver"])
        self.assertContains(self.client.get("/places/", {"age": 16}), "Open to you at 16")

    def test_six_places_first_then_the_rest(self):
        for number in range(8):
            make(f"Place {number}")
        page = self.client.get("/places/", {"show": "places"})
        self.assertContains(page, "Show 2 more places")
        self.assertContains(page, 'data-interest="" hidden', count=2)
        page = self.client.get("/places/", {"show": "places", "all": "1"})
        self.assertNotContains(page, "more places")
        self.assertNotContains(page, 'data-interest="" hidden')

    def test_saving_from_the_list(self):
        good = make("Good", min_age=14)
        self.assertContains(self.client.get("/places/"), "Sign up to save Good")
        self.student()
        make("Older", min_age=19)
        page = self.client.get("/places/", {"picked": 1, "show": "places"})
        self.assertContains(page, 'aria-label="Save Good"')
        self.assertNotContains(page, "Save Older")
        url = f"/programs/{good.pk}/step/"
        reply = self.client.post(url, {"step": "saved", "next": page.context["here"]}, follow=True)
        self.assertContains(reply, "Take Good off my list")
        self.client.post(url, {"step": "applied"})
        page = self.client.get("/places/", {"picked": 1})
        self.assertNotContains(page, "Take Good off my list")
        self.assertContains(page, '<span class="saved">Applied</span>')

    def test_pictures(self):
        program = make("Garden")
        self.assertEqual(program.drawing, "")
        program.interests.add(self.food)
        self.assertEqual(Program.objects.get().drawing, "food")
        program.picture = "garden"
        self.assertEqual(program.drawing, "garden")

    def test_every_interest_has_a_place_and_a_picture(self):
        call_command("add_samples", verbosity=0)
        for interest in Interest.objects.exclude(pk__in=[self.arts.pk, self.food.pk]):
            page = self.client.get("/places/", {"interest": interest.slug})
            self.assertTrue(page.context["programs"], interest.name)
            picture = render_to_string("programs/building.svg", {"slug": interest.slug})
            self.assertNotEqual(picture, render_to_string("programs/building.svg", {"slug": "nothing"}), interest.name)

    def test_says_when_a_pick_has_no_place_in_that_city(self):
        make("Paint").interests.add(self.arts)
        make("Cook", city="richmond").interests.add(self.food)
        page = self.client.get("/places/", {"interest": ["arts", "food"], "city": "vancouver", "show": "places"})
        self.assertContains(page, "Nothing for Food in Vancouver yet.")
        page = self.client.get("/places/?" + page.context["anywhere"])
        self.assertEqual({p.name for p in page.context["programs"]}, {"Paint", "Cook"})
        self.assertNotContains(page, "Nothing for")

    def test_outdoors_and_photo_samples_really_fit(self):
        call_command("add_samples", verbosity=0)
        page = self.client.get("/places/", {"interest": ["outdoors", "photo"], "age": 14, "city": "vancouver"})
        self.assertEqual([p.name for p in page.context["programs"]][0], "Nature photo walk")
        self.assertEqual(page.context["missing"], [])


class MagicHouseTests(TestCase):
    def setUp(self):
        call_command("add_samples", verbosity=0)

    def test_every_interest_is_a_book_with_a_drawing(self):
        page = self.client.get("/")
        slugs = [book["slug"] for book in page.context["start"]["books"]]
        self.assertEqual(sorted(slugs), sorted([*Interest.objects.values_list("slug", flat=True), "other"]))
        for slug in slugs:
            self.assertContains(page, f'<template data-art="{slug}">', count=1)

    def test_picks_in_the_address_come_back(self):
        page = self.client.get("/", {"interest": ["photo", "bad"], "age": 15, "city": "richmond"})
        self.assertEqual(page.context["start"]["picked"], [])  # One made-up pick drops them all, as on the places page.
        page = self.client.get("/", {"interest": ["photo", "music"], "other": "on", "q": "</script>chess", "age": 15})
        self.assertEqual(sorted(page.context["start"]["picked"]), ["music", "other", "photo"])
        self.assertContains(page, 'value="15"', count=1)
        self.assertContains(page, "&lt;/script&gt;chess")
        self.assertNotContains(page, "</script>chess")

    def test_places_lead_back_to_the_library(self):
        picks = {"interest": "photo", "age": 15, "house": 1, "show": "places"}
        page = self.client.get("/places/", picks)
        self.assertContains(page, 'href="/?interest=photo&amp;age=15&amp;house=1#library"')
        self.assertTrue(all(p.min_age <= 15 for p in page.context["programs"]))
        del picks["house"]
        self.assertContains(self.client.get("/places/", picks), "Change my picks")
