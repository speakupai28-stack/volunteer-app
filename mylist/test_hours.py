import uuid
from datetime import timedelta

from django.test import TestCase
from django.utils import timezone

from accounts.models import User
from .models import ListedPlace, Shift
from .tests import program


class HoursTests(TestCase):
    def setUp(self):
        self.student = User.objects.create_user("jo@example.com", "x")
        self.client.force_login(self.student)
        self.garden = program()
        ListedPlace.objects.create(user=self.student, program=self.garden, step="joined")

    def submit(self, **changes):
        data = {"program": self.garden.pk, "date": timezone.localdate(), "hours": "1.25",
                "description": "Planted carrots.", "submission": uuid.uuid4()}
        return self.client.post("/hours/", {**data, **changes}, follow=True)

    def test_journal_entry_and_retry(self):
        self.assertContains(self.client.get("/my-list/"), f'/hours/?program={self.garden.pk}')
        token = uuid.uuid4()
        self.assertContains(self.submit(submission=token), "Planted carrots.")
        self.submit(submission=token)
        self.assertEqual(Shift.objects.count(), 1)
        self.assertEqual(Shift.objects.get().status, "pending")
        self.garden.delete()
        self.assertContains(self.client.get("/hours/"), "Garden")

    def test_total_across_programs_and_dates(self):
        second = program("Park")
        ListedPlace.objects.create(user=self.student, program=second, step="joined")
        self.submit(hours="11")
        self.assertContains(self.submit(hours="1.25", program=second.pk), "12 hours per day")
        self.submit(hours="1", program=second.pk)
        self.submit(hours="12", date=timezone.localdate() - timedelta(days=1))
        self.assertEqual(Shift.objects.count(), 3)

    def test_validation(self):
        self.submit(date=timezone.localdate() + timedelta(days=1))
        self.submit(hours="0")
        self.submit(hours="12.01")
        self.submit(description=" ")
        self.assertFalse(Shift.objects.exists())

    def test_access_is_private_and_requires_membership(self):
        self.submit()
        other = User.objects.create_user("alex@example.com", "x")
        self.client.force_login(other)
        ListedPlace.objects.create(user=other, program=self.garden, step="applied")
        self.assertNotContains(self.submit(), "Planted carrots.")
        self.assertFalse(Shift.objects.filter(user=other).exists())
        self.client.logout()
        self.assertEqual(self.client.get("/hours/").status_code, 302)
