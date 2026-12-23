"""Fills the site with made-up programs: python manage.py add_samples
Take them away again with:             python manage.py add_samples --remove"""
from django.core.management.base import BaseCommand
from django.db import transaction

from programs.models import Interest, Program

INTERESTS = {
    "animals": "Animals", "arts": "Arts and culture", "environment": "Environment",
    "food": "Food and hunger", "health": "Health", "kids": "Helping kids",
    "seniors": "Seniors", "sports": "Sports", "tech": "Technology",
}
V, R = Program.City.VANCOUVER, Program.City.RICHMOND

# name, organization, summary, description, city, area, time, age, interests, consent, record check, training
SAMPLES = [
    ("Shoreline cleanup crew", "Sample Shore Group", "Pick up litter along the water and count what you find.", "You'll work in a small team with gloves and bags. At the end, you'll sort and count the litter so the group can share the results.", V, "Kitsilano", "3 hours, one Saturday a month", 13, ["environment"], True, False, False),
    ("Community garden helper", "Sample Garden Society", "Plant, water and harvest vegetables that go to local families.", "You'll look after garden beds with an adult leader. No gardening experience needed, but you will get muddy.", R, "Steveston", "2 hours a week, spring to fall", 13, ["environment", "food"], True, False, False),
    ("Library reading buddy", "Sample Reading Club", "Read with younger kids and help them enjoy books.", "You'll be paired with a child in Grades 1 to 3. You'll read together, play word games and cheer them on.", R, "City Centre", "1 hour, Wednesdays after school", 14, ["kids"], True, False, True),
    ("Food hub sorter", "Sample Food Hub", "Sort donated food and pack boxes for families.", "You'll check dates, sort food and pack boxes with a team. You'll be standing for most of the shift.", V, "Strathcona", "3 hours, evenings or weekends", 15, ["food"], True, False, True),
    ("Festival set-up team", "Sample Arts Festival", "Help build, decorate and run a neighbourhood arts festival.", "You'll put up signs, help artists carry things in and answer visitors' questions.", V, "Mount Pleasant", "One weekend in June", 14, ["arts"], True, False, False),
    ("Tech help for seniors", "Sample Seniors Centre", "Show seniors how to use their phones and video call family.", "You'll sit with one person at a time and help with whatever they bring. Patience matters more than being a tech expert.", R, "Brighouse", "2 hours, Sundays", 15, ["seniors", "tech"], True, False, True),
    ("Youth soccer helper", "Sample Kids Soccer", "Set up drills and help coach players aged 5 to 8.", "You'll help the coach set up, join in with drills and keep the games friendly.", V, "Hastings-Sunrise", "2 hours, Saturday mornings", 14, ["sports", "kids"], True, False, False),
    ("Shelter care assistant", "Sample Animal Shelter", "Clean, feed and spend time with cats and rabbits.", "You'll clean cages, fill food bowls and help shy animals get used to people.", V, "East Vancouver", "3 hours a week for 4 months", 16, ["animals"], False, False, True),
    ("Hospital welcome desk", "Sample Hospital Volunteers", "Greet visitors and help them find their way.", "You'll give directions, walk with visitors who need help and keep the desk tidy.", R, "City Centre", "3 hours a week for 6 months", 16, ["health", "seniors"], False, True, True),
    ("Weekend meal driver", "Sample Meal Delivery", "Deliver warm meals to people who can't leave home.", "You'll pick up meals, drive a set route and check in with each person.", V, "Fairview", "2 hours, weekends", 19, ["food", "seniors"], False, True, True),
]

# Samples that need their own drawing. The rest use the one for their first interest.
PICTURES = {
    "Shoreline cleanup crew": "shore", "Community garden helper": "garden", "Library reading buddy": "library",
    "Youth soccer helper": "sports", "Tech help for seniors": "tech", "Weekend meal driver": "van",
}


class Command(BaseCommand):
    help = "Adds made-up sample programs, or removes them with --remove."

    def add_arguments(self, parser):
        parser.add_argument("--remove", action="store_true")

    @transaction.atomic
    def handle(self, *args, **options):
        if options["remove"]:
            samples = Program.objects.filter(is_sample=True)
            count = samples.count()
            samples.delete()
            self.stdout.write(f"Removed {count} sample programs.")
            return
        interests = {s: Interest.objects.get_or_create(slug=s, defaults={"name": n})[0] for s, n in INTERESTS.items()}
        for name, org, summary, text, city, area, time, age, likes, consent, check, training in SAMPLES:
            program, _ = Program.objects.update_or_create(
                name=name, is_sample=True,
                defaults=dict(
                    organization=org, summary=summary, description=text, city=city, area=area,
                    time_commitment=time, min_age=age, needs_parent_consent=consent,
                    needs_record_check=check, needs_training=training, status=Program.Status.LISTED,
                    picture=PICTURES.get(name, ""),
                ),
            )
            program.interests.set([interests[s] for s in likes])
        self.stdout.write(f"Added {len(SAMPLES)} sample programs.")
